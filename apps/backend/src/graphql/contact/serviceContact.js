import { contactMessageEmail } from "../../email/events.js";
import { withEmails } from "../../email/queue.js";
import { ACTIVITY_ACTIONS, ENTITY_TYPES, logActivity } from "../../lib/activity.js";

const MESSAGES = Object.freeze({
  HONEYPOT: "Contact message discarded: the honeypot field was filled in.",
});

function isHoneypotFilled(website) {
  return typeof website === "string" && website.trim().length > 0;
}

/**
 * Stores a contact message, logs it and queues the email to the contact inbox after commit.
 * Returns `{ receivedAt }` only, never the submitted values. A filled honeypot gets the same
 * receipt with nothing stored or sent, so a bot cannot tell it was caught.
 */
// The row is the record of truth: the email is best effort (no outbox yet), and the notifier
// never throws, so a lost email never loses the message.
export async function submitContactMessage(context, { name, email, business, topic, message, website }) {
  if (isHoneypotFilled(website)) {
    context.log?.info({ topic }, MESSAGES.HONEYPOT);
    return { receivedAt: new Date() };
  }

  return withEmails(context.notifier, (emails) =>
    context.prisma.$transaction(async (tx) => {
      const row = await tx.contactMessage.create({
        data: { name, email, business: business ?? null, topic, message },
        select: { id: true, createdAt: true },
      });

      await logActivity(tx, {
        entityType: ENTITY_TYPES.CONTACT_MESSAGE,
        entityId: row.id,
        action: ACTIVITY_ACTIONS.CREATED,
        ownerAccountId: null,
        performedByUserId: context.userId ?? null,
        metadata: { topic },
      });

      emails.push(contactMessageEmail({ contactMessageId: row.id }));

      return { receivedAt: row.createdAt };
    }),
  );
}
