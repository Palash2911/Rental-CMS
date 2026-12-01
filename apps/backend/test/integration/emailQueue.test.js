import assert from "node:assert/strict";
import { once } from "node:events";
import { after, beforeEach, describe, it } from "node:test";

import { Queue, Worker } from "bullmq";

import { contactMessageEmail, tenantInvitationEmail } from "../../src/email/events.js";
import { EMAIL_FAILURES, EmailDeliveryError } from "../../src/email/gateway.js";
import { createEmailProcessor } from "../../src/email/processor.js";
import {
  CONTACT_DAILY_EMAIL_BUDGET,
  createEmailNotifier,
  DAILY_EMAIL_BUDGET_PER_ACCOUNT,
  EMAIL_JOB_OPTIONS,
  EMAIL_QUEUE,
} from "../../src/email/queue.js";
import { closeRedisClient, createWorkerRedisClient } from "../../src/redis.js";
import { prisma, resetDatabase } from "../support/db.js";
import { fakeEmailGateway } from "../support/email.js";
import { createHouse, createInvitation, createOwnerAccount, createUser, recordingLogger } from "../support/factories.js";
import { redis, unreachableRedis } from "../support/redis.js";

// Producer on the API's shared fail-fast client, consumer on a worker client, both on the
// test Redis database 15 that resetDatabase() flushes.
const connection = createWorkerRedisClient(process.env.REDIS_URL, { onError: () => {} });
const queue = new Queue(EMAIL_QUEUE, { connection: redis });
const workers = [];

after(async () => {
  await Promise.all(workers.map((worker) => worker.close()));
  await queue.close();
  await closeRedisClient(connection);
});

async function invitationEmail() {
  const owner = await createUser();
  const account = await createOwnerAccount(owner, { name: "Harbour Rentals" });
  const house = await createHouse(account, { name: "Unit 4" });
  const invitation = await createInvitation(house, owner, { email: "invitee@example.test" });
  return tenantInvitationEmail({ ownerAccountId: account.id, invitationId: invitation.id });
}

function notifierFor(log = recordingLogger(), options = {}) {
  return createEmailNotifier({ queue, redis, log, ...options });
}

function startWorker(email) {
  let worker;
  worker = new Worker(
    EMAIL_QUEUE,
    createEmailProcessor({
      prisma,
      emailGateway: email.gateway,
      from: "Rental CMS <notifications@example.test>",
      frontendUrl: "https://app.example.test",
      log: recordingLogger(),
      rateLimit: (ms) => queue.rateLimit(ms),
    }),
    { connection, concurrency: 1 },
  );
  workers.push(worker);
  return worker;
}

beforeEach(resetDatabase);

describe("email queue", () => {
  it("queues each email once under its key with exponential backoff, dropping a duplicate enqueue", async () => {
    const email = await invitationEmail();
    const notifier = notifierFor();

    await notifier.enqueue([email]);
    await notifier.enqueue([email]);

    const job = await queue.getJob(email.key);
    assert.equal(job.id, email.key);
    assert.equal(job.name, email.type);
    assert.deepEqual(job.data, email.data);
    assert.equal(job.opts.attempts, EMAIL_JOB_OPTIONS.attempts);
    assert.deepEqual(job.opts.backoff, { type: "exponential", delay: 30_000 });
    assert.equal((await queue.getJobCounts("waiting")).waiting, 1);
  });

  it("fails open when Redis is down: the caller carries on and a warning names the email, not the address", async () => {
    const email = await invitationEmail();
    const log = recordingLogger();
    const down = unreachableRedis();
    const downQueue = new Queue(EMAIL_QUEUE, { connection: down });
    const started = Date.now();

    await createEmailNotifier({ queue: downQueue, redis: down, log }).enqueue([email]);

    assert.ok(Date.now() - started < 3000, "enqueue should give up quickly");
    assert.equal(log.entries[0].level, "warn");
    assert.equal(log.entries[0].args[0].emailKey, email.key);
    assert.doesNotMatch(JSON.stringify(log.entries), /invitee@example\.test/);
  });

  it("sends a queued email through a real worker after a rate limit, with one idempotency key", async () => {
    const email = await invitationEmail();
    const gateway = fakeEmailGateway([
      new EmailDeliveryError(EMAIL_FAILURES.RATE_LIMITED, { errorName: "rate_limit_exceeded", retryAfterMs: 100 }),
    ]);
    const worker = startWorker(gateway);
    const completed = once(worker, "completed");

    await notifierFor().enqueue([email]);
    const [job, result] = await completed;

    assert.deepEqual(result, { sent: true, alreadySent: false });
    assert.equal(job.id, email.key);
    assert.deepEqual(gateway.sent.map((sent) => sent.idempotencyKey), [email.key, email.key]);
    assert.equal(gateway.sent[1].to, "invitee@example.test");
  });

  it("fails a permanently refused email on its first attempt, without retrying", async () => {
    const email = await invitationEmail();
    const gateway = fakeEmailGateway([new EmailDeliveryError(EMAIL_FAILURES.PERMANENT, { errorName: "validation_error" })]);
    const worker = startWorker(gateway);
    const failed = once(worker, "failed");

    await notifierFor().enqueue([email]);
    const [job] = await failed;

    assert.equal(job.attemptsMade, 1);
    assert.equal(gateway.sent.length, 1);
    assert.equal(await (await queue.getJob(email.key)).getState(), "failed");
  });
});

describe("daily email budget per owner account", () => {
  function emailFor(ownerAccountId, index) {
    return {
      type: "paymentFailed",
      key: `budget-test/${ownerAccountId}/${index}`,
      ownerAccountId,
      data: { ownerAccountId },
    };
  }

  it(`queues ${DAILY_EMAIL_BUDGET_PER_ACCOUNT} emails per account per UTC day, drops the rest and logs each drop`, async () => {
    const log = recordingLogger();
    const now = new Date("2026-11-22T10:00:00.000Z");
    const notifier = notifierFor(log, { now: () => now });
    const emails = Array.from({ length: DAILY_EMAIL_BUDGET_PER_ACCOUNT + 2 }, (_, index) => emailFor("cacctbudget1", index));

    await notifier.enqueue(emails);

    // By key, not by waiting count: a worker from an earlier test in this file may already be
    // processing them.
    const queued = await Promise.all(emails.map((email) => queue.getJob(email.key)));
    assert.deepEqual(
      queued.map((job) => job !== undefined),
      emails.map((_, index) => index < DAILY_EMAIL_BUDGET_PER_ACCOUNT),
    );
    const drops = log.entries.filter((entry) => entry.args[1] === "Email dropped: the owner account has used its daily email budget.");
    assert.deepEqual(drops.map((entry) => entry.args[0].emailKey), emails.slice(-2).map((email) => email.key));
    assert.equal(drops[0].level, "warn");
  });

  it("keeps each account's budget separate and starts a new one the next UTC day", async () => {
    const day = new Date("2026-11-22T23:59:00.000Z");
    const nextDay = new Date("2026-11-23T00:01:00.000Z");
    const full = Array.from({ length: DAILY_EMAIL_BUDGET_PER_ACCOUNT }, (_, index) => emailFor("cacctbudget2", index));

    await notifierFor(recordingLogger(), { now: () => day }).enqueue(full);
    await notifierFor(recordingLogger(), { now: () => day }).enqueue([emailFor("cacctbudget3", 0)]);
    await notifierFor(recordingLogger(), { now: () => nextDay }).enqueue([emailFor("cacctbudget2", 99)]);

    assert.ok(await queue.getJob(emailFor("cacctbudget3", 0).key));
    assert.ok(await queue.getJob(emailFor("cacctbudget2", 99).key));
  });

  it("drops an email that names no owner account", async () => {
    const log = recordingLogger();
    const email = { ...emailFor("x", 0), ownerAccountId: undefined };

    await notifierFor(log).enqueue([email]);

    assert.equal(await queue.getJob(email.key), undefined);
    assert.equal(log.entries[0].level, "error");
  });
});

describe("global contact email budget", () => {
  const OVER_CONTACT_BUDGET =
    "Email dropped: the contact form has used its daily email budget. The message is stored.";

  function contactEmail(index) {
    return contactMessageEmail({ contactMessageId: `ccontactbudget${index}` });
  }

  it(`queues ${CONTACT_DAILY_EMAIL_BUDGET} contact emails per UTC day, drops the rest and logs each drop at warn`, async () => {
    const log = recordingLogger();
    const now = new Date("2026-11-22T10:00:00.000Z");
    const emails = Array.from({ length: CONTACT_DAILY_EMAIL_BUDGET + 2 }, (_, index) => contactEmail(index));

    await notifierFor(log, { now: () => now }).enqueue(emails);

    const queued = await Promise.all(emails.map((email) => queue.getJob(email.key)));
    assert.deepEqual(
      queued.map((job) => job !== undefined),
      emails.map((_, index) => index < CONTACT_DAILY_EMAIL_BUDGET),
    );
    const drops = log.entries.filter((entry) => entry.args[1] === OVER_CONTACT_BUDGET);
    assert.deepEqual(drops.map((entry) => entry.args[0].emailKey), emails.slice(-2).map((email) => email.key));
    assert.ok(drops.every((entry) => entry.level === "warn"));
  });

  it("starts a new contact budget the next UTC day and never charges an owner account's budget", async () => {
    const day = new Date("2026-11-22T23:59:00.000Z");
    const nextDay = new Date("2026-11-23T00:01:00.000Z");
    const full = Array.from({ length: CONTACT_DAILY_EMAIL_BUDGET }, (_, index) => contactEmail(index));
    const accountEmail = {
      type: "paymentFailed",
      key: "contact-budget-test/account/0",
      ownerAccountId: "cacctcontact1",
      data: { ownerAccountId: "cacctcontact1" },
    };

    await notifierFor(recordingLogger(), { now: () => day }).enqueue(full);
    await notifierFor(recordingLogger(), { now: () => day }).enqueue([accountEmail]);
    await notifierFor(recordingLogger(), { now: () => nextDay }).enqueue([contactEmail(99)]);

    assert.ok(await queue.getJob(accountEmail.key));
    assert.ok(await queue.getJob(contactEmail(99).key));
  });

  it("applies only to contactMessage: any other email with no owner account is still dropped at error", async () => {
    const log = recordingLogger();
    const orphan = {
      type: "trialEnding",
      key: "contact-budget-test/orphan",
      ownerAccountId: null,
      data: {},
    };
    const contact = contactEmail(0);
    const now = new Date("2026-11-22T10:00:00.000Z");

    await notifierFor(log, { now: () => now }).enqueue([orphan, contact]);

    assert.equal(await queue.getJob(orphan.key), undefined);
    assert.ok(await queue.getJob(contact.key));
    assert.deepEqual(
      log.entries.map((entry) => [entry.level, entry.args[1]]),
      [["error", "Email dropped: it names no owner account to charge."]],
    );
    assert.deepEqual(await redis.keys("email-budget-contact:*"), ["email-budget-contact:2026-11-22"]);
    assert.equal(Number(await redis.get("email-budget-contact:2026-11-22")), 1);
  });
});
