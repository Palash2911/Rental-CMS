import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { RATE_LIMITS } from "../../src/lib/rateLimit.js";
import { prisma, resetDatabase } from "../support/db.js";
import { postGraphql, startTestServer, tokenFor } from "../support/http.js";
import { redis, unreachableRedis } from "../support/redis.js";

const INPUT = `{ name: "Morgan Agent", email: "morgan@example.test", topic: OTHER, message: "Hello." }`;
const SUBMIT = `mutation { submitContactMessage(input: ${INPUT}) { receivedAt } }`;
const LEAVE = `mutation { leaveAccount(ownerAccountId: "cjld2cjxh0000qzrmn831i7rn") { id } }`;
const CHECKOUT = `mutation { startCheckout(ownerAccountId: "cjld2cjxh0000qzrmn831i7rn", plan: STARTER, interval: MONTH) { url } }`;
const EXPORT = `query { tenancyExport(tenantAssignmentId: "cjld2cjxh0000qzrmn831i7rn") { generatedAt } }`;

const HTTP_OK = 200;
const HTTP_TOO_MANY_REQUESTS = 429;
const CONTACT_LIMIT = RATE_LIMITS.CONTACT.limit;
const CONTACT_WINDOW_SECONDS = RATE_LIMITS.CONTACT.windowMs / 1000;
const ANONYMOUS_WINDOW_SECONDS = 60;

function aliasedSubmits(count) {
  const fields = Array.from(
    { length: count },
    (_, index) => `s${index}: submitContactMessage(input: ${INPUT}) { receivedAt }`,
  );
  return `mutation { ${fields.join(" ")} }`;
}

async function repeat(count, operation) {
  const results = [];

  for (let index = 0; index < count; index += 1) {
    results.push(await operation(index));
  }

  return results;
}

function assertAllOk(results) {
  for (const [index, result] of results.entries()) {
    assert.equal(result.status, HTTP_OK, `request ${index + 1} got ${result.status}`);
    assert.equal(result.body.errors, undefined, `request ${index + 1}: ${JSON.stringify(result.body.errors)}`);
  }
}

// The contact window is an hour, so Retry-After can exceed the 60 seconds of the other buckets.
function assertContactLimited(result) {
  assert.equal(result.status, HTTP_TOO_MANY_REQUESTS);
  const [error] = result.body.errors;
  assert.equal(error.extensions.code, "TOO_MANY_REQUESTS");

  const seconds = error.extensions.retryAfterSeconds;
  assert.ok(
    Number.isInteger(seconds) && seconds > ANONYMOUS_WINDOW_SECONDS && seconds <= CONTACT_WINDOW_SECONDS,
    `retryAfterSeconds ${seconds}`,
  );
  assert.equal(result.headers.get("retry-after"), String(seconds));
}

async function bucketCounts() {
  const keys = await redis.keys("ratelimit:*");
  const counts = {};

  for (const key of keys) {
    const bucket = key.split(":")[1];
    counts[bucket] = (counts[bucket] ?? 0) + Number(await redis.get(key));
  }

  return counts;
}

beforeEach(resetDatabase);

describe("contact limit (5 per hour per IP)", () => {
  it("allows 5 submissions and refuses the 6th with HTTP 429 before anything is stored", async () => {
    const { url } = await startTestServer();

    assertAllOk(await repeat(CONTACT_LIMIT, () => postGraphql(url, SUBMIT)));
    assertContactLimited(await postGraphql(url, SUBMIT));

    assert.equal(await prisma.contactMessage.count(), CONTACT_LIMIT);
  });

  it("starts a one-hour window on the first submission, separate from the 60-second IP window", async () => {
    const { url } = await startTestServer();

    await postGraphql(url, SUBMIT);

    const [contactKey] = await redis.keys("ratelimit:contact:*");
    const [ipKey] = await redis.keys("ratelimit:ip:*");
    const contactTtl = await redis.pttl(contactKey);
    const ipTtl = await redis.pttl(ipKey);
    assert.ok(contactTtl > (CONTACT_WINDOW_SECONDS - 60) * 1000 && contactTtl <= CONTACT_WINDOW_SECONDS * 1000, `contact ttl ${contactTtl}`);
    assert.ok(ipTtl > 0 && ipTtl <= ANONYMOUS_WINDOW_SECONDS * 1000, `ip ttl ${ipTtl}`);
  });

  it("counts every aliased submission, so one request cannot send more than the limit", async () => {
    const { url } = await startTestServer();

    assertContactLimited(await postGraphql(url, aliasedSubmits(CONTACT_LIMIT + 1)));

    assert.equal(await prisma.contactMessage.count(), 0);
  });

  it("counts signed-in callers by IP too, whoever is signed in", async () => {
    const { url } = await startTestServer();

    assertAllOk(
      await repeat(CONTACT_LIMIT, (index) =>
        postGraphql(url, SUBMIT, index % 2 === 0 ? { token: tokenFor("contactUserA") } : {}),
      ),
    );
    assertContactLimited(await postGraphql(url, SUBMIT, { token: tokenFor("contactUserB") }));
  });

  it("starts no bucket but ip and contact for anonymous callers, whatever they run", async () => {
    const { url } = await startTestServer();

    await postGraphql(url, SUBMIT);
    await postGraphql(url, aliasedSubmits(2));
    await postGraphql(url, LEAVE);
    await postGraphql(url, CHECKOUT);
    await postGraphql(url, EXPORT);

    assert.deepEqual(await bucketCounts(), { ip: 5, contact: 3 });
  });

  it("keeps counting a signed-in caller's submissions against their mutation bucket", async () => {
    const { url } = await startTestServer();

    await postGraphql(url, SUBMIT, { token: tokenFor("contactUserC") });

    assert.deepEqual(await bucketCounts(), { user: 1, contact: 1, mutation: 1 });
  });

  it("does not count other mutations against the contact bucket", async () => {
    const { url } = await startTestServer();

    await postGraphql(url, LEAVE, { token: tokenFor("contactUserD") });

    assert.equal((await bucketCounts()).contact, undefined);
  });
});

describe("contact limit client IP", () => {
  it("ignores X-Forwarded-For unless TRUST_PROXY is set", async () => {
    const { url } = await startTestServer();

    assertAllOk(
      await repeat(CONTACT_LIMIT, (index) =>
        postGraphql(url, SUBMIT, { headers: { "x-forwarded-for": `203.0.113.${index}` } }),
      ),
    );
    assertContactLimited(await postGraphql(url, SUBMIT, { headers: { "x-forwarded-for": "198.51.100.1" } }));
  });

  it("with TRUST_PROXY, limits a whole IPv6 /64 as one client and other clients separately", async () => {
    const { url } = await startTestServer({ trustProxy: true });
    const from = (ip) => ({ headers: { "x-forwarded-for": ip } });

    assertAllOk(
      await repeat(CONTACT_LIMIT, (index) => postGraphql(url, SUBMIT, from(`2001:db8:0:1::${index + 1}`))),
    );
    assertContactLimited(await postGraphql(url, SUBMIT, from("2001:db8:0:1:ffff:ffff:ffff:ffff")));
    assertAllOk([await postGraphql(url, SUBMIT, from("2001:db8:0:2::1"))]);
    assertAllOk([await postGraphql(url, SUBMIT, from("203.0.113.7"))]);
  });

  it("fails open when Redis is down: the message is still accepted and stored", async () => {
    const { url } = await startTestServer({ redis: unreachableRedis() });

    assertAllOk(await repeat(CONTACT_LIMIT + 1, () => postGraphql(url, SUBMIT)));

    assert.equal(await prisma.contactMessage.count(), CONTACT_LIMIT + 1);
  });
});
