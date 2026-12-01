import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { Queue } from "bullmq";

import { EMAIL_TYPES } from "../../src/email/events.js";
import { createEmailNotifier, EMAIL_QUEUE } from "../../src/email/queue.js";
import { schema } from "../../src/graphql/rootSchema.js";
import { prisma, resetDatabase } from "../support/db.js";
import { recordingNotifier } from "../support/email.js";
import {
  anonymousContext,
  contextFor,
  createUser,
  recordingLogger,
  tokenContext,
} from "../support/factories.js";
import { expectData, expectError, run } from "../support/graphql.js";
import { unreachableRedis } from "../support/redis.js";

const SUBMIT = `mutation ($input: SubmitContactMessageInput!) {
  submitContactMessage(input: $input) { __typename receivedAt }
}`;

const BAD_USER_INPUT = "BAD_USER_INPUT";
const ISO_UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function validInput(overrides = {}) {
  return {
    name: "Morgan Agent",
    email: "morgan@example.test",
    business: "Harbour Rentals",
    topic: "ENTERPRISE",
    message: "We manage 120 tenants across three offices.",
    ...overrides,
  };
}

function anonymousWith(notifier) {
  return { ...anonymousContext(), notifier };
}

function fieldErrorPaths(error) {
  return error.extensions.fieldErrors.map(({ path }) => path).sort();
}

beforeEach(resetDatabase);

describe("submitContactMessage", () => {
  it("stores the message for an anonymous visitor, logs it and queues one email to the inbox", async () => {
    const notifier = recordingNotifier();

    const data = expectData(await run(anonymousWith(notifier), SUBMIT, { input: validInput() }));

    const [stored] = await prisma.contactMessage.findMany();
    assert.deepEqual(
      { name: stored.name, email: stored.email, business: stored.business, topic: stored.topic, message: stored.message },
      validInput(),
    );
    assert.equal(data.submitContactMessage.receivedAt, stored.createdAt.toISOString());

    const [entry] = await prisma.activityLog.findMany();
    assert.deepEqual(
      {
        entityType: entry.entityType,
        entityId: entry.entityId,
        action: entry.action,
        ownerAccountId: entry.ownerAccountId,
        performedByUserId: entry.performedByUserId,
        metadata: entry.metadata,
      },
      {
        entityType: "ContactMessage",
        entityId: stored.id,
        action: "CREATED",
        ownerAccountId: null,
        performedByUserId: null,
        metadata: { topic: "ENTERPRISE" },
      },
    );

    assert.deepEqual(notifier.emails, [
      {
        type: EMAIL_TYPES.CONTACT_MESSAGE,
        key: `contact-message/${stored.id}`,
        ownerAccountId: null,
        data: { contactMessageId: stored.id },
      },
    ]);
  });

  it("records the signed-in user as the actor and needs no User row or guard", async () => {
    const user = await createUser();
    const tokenOnly = tokenContext({ userId: "uidWithNoUserRow1234567890ab" });

    expectData(await run(contextFor(user), SUBMIT, { input: validInput() }));
    expectData(await run(tokenOnly, SUBMIT, { input: validInput({ topic: "BILLING" }) }));

    const entries = await prisma.activityLog.findMany({ orderBy: { createdAt: "asc" } });
    assert.deepEqual(
      entries.map(({ performedByUserId }) => performedByUserId).sort(),
      [user.id, "uidWithNoUserRow1234567890ab"].sort(),
    );
    assert.equal(await prisma.contactMessage.count(), 2);
  });

  it("trims every field, lowercases the email and accepts a missing business", async () => {
    expectData(
      await run(anonymousContext(), SUBMIT, {
        input: validInput({
          name: "  Morgan Agent  ",
          email: "  Morgan@Example.TEST ",
          business: null,
          message: "\n  Hello.  \n",
        }),
      }),
    );

    const stored = await prisma.contactMessage.findFirst();
    assert.deepEqual(
      { name: stored.name, email: stored.email, business: stored.business, message: stored.message },
      { name: "Morgan Agent", email: "morgan@example.test", business: null, message: "Hello." },
    );
  });

  it("never echoes the submitted values: the receipt holds receivedAt only", async () => {
    const receiptType = schema.getType("ContactMessageReceipt");
    assert.deepEqual(Object.keys(receiptType.getFields()), ["receivedAt"]);

    const input = validInput();
    const data = expectData(await run(anonymousContext(), SUBMIT, { input }));

    assert.deepEqual(Object.keys(data.submitContactMessage).sort(), ["__typename", "receivedAt"]);
    assert.match(data.submitContactMessage.receivedAt, ISO_UTC_TIMESTAMP);

    const body = JSON.stringify(data);
    for (const value of [input.name, input.email, input.business, input.message]) {
      assert.ok(!body.includes(value), `receipt contains ${value}`);
    }
  });

  it("returns field errors for every invalid field and stores nothing", async () => {
    const notifier = recordingNotifier();

    const error = expectError(
      await run(anonymousWith(notifier), SUBMIT, {
        input: validInput({
          name: "   ",
          email: "not-an-email",
          business: "",
          message: "x".repeat(5001),
        }),
      }),
      BAD_USER_INPUT,
    );

    assert.deepEqual(fieldErrorPaths(error), ["input.business", "input.email", "input.message", "input.name"]);
    assert.equal(await prisma.contactMessage.count(), 0);
    assert.equal(await prisma.activityLog.count(), 0);
    assert.equal(notifier.emails.length, 0);
  });

  it("enforces the length limits on name, business and email", async () => {
    const error = expectError(
      await run(anonymousContext(), SUBMIT, {
        input: validInput({
          name: "n".repeat(101),
          business: "b".repeat(101),
          email: `${"e".repeat(250)}@example.test`,
        }),
      }),
      BAD_USER_INPUT,
    );

    assert.deepEqual(fieldErrorPaths(error), ["input.business", "input.email", "input.name"]);
  });

  it("accepts values at the maximum lengths", async () => {
    expectData(
      await run(anonymousContext(), SUBMIT, {
        input: validInput({ name: "n".repeat(100), business: "b".repeat(100), message: "m".repeat(5000) }),
      }),
    );

    assert.equal(await prisma.contactMessage.count(), 1);
  });

  it("refuses a topic outside ContactTopic before the resolver runs", async () => {
    const result = await run(anonymousContext(), SUBMIT, { input: validInput({ topic: "SALES" }) });

    assert.ok(result.errors?.length);
    assert.equal(await prisma.contactMessage.count(), 0);
  });

  it("answers a filled honeypot with a normal receipt but stores, logs and sends nothing", async () => {
    const notifier = recordingNotifier();

    const data = expectData(
      await run(anonymousWith(notifier), SUBMIT, { input: validInput({ website: "https://spam.example.test" }) }),
    );

    assert.match(data.submitContactMessage.receivedAt, ISO_UTC_TIMESTAMP);
    assert.equal(await prisma.contactMessage.count(), 0);
    assert.equal(await prisma.activityLog.count(), 0);
    assert.equal(notifier.emails.length, 0);
  });

  it("treats an empty or blank honeypot as not filled", async () => {
    for (const website of ["", "   ", null]) {
      expectData(await run(anonymousContext(), SUBMIT, { input: validInput({ website }) }));
    }

    assert.equal(await prisma.contactMessage.count(), 3);
  });

  it("keeps the stored message and returns the receipt when the email cannot be queued", async () => {
    const log = recordingLogger();
    const down = unreachableRedis();
    const downQueue = new Queue(EMAIL_QUEUE, { connection: down });
    const notifier = createEmailNotifier({ queue: downQueue, redis: down, log });

    try {
      const data = expectData(await run({ ...anonymousContext(), notifier, log }, SUBMIT, { input: validInput() }));

      const stored = await prisma.contactMessage.findFirst();
      assert.ok(stored);
      assert.equal(data.submitContactMessage.receivedAt, stored.createdAt.toISOString());
      assert.equal(await prisma.activityLog.count(), 1);
      assert.ok(log.entries.some((entry) => entry.level === "warn"));
      assert.doesNotMatch(JSON.stringify(log.entries), /morgan@example\.test/);
    } finally {
      await downQueue.close();
    }
  });
});
