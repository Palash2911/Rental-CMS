import { formatDate, renderLayout, subjectLine } from "./layout.js";

const TOPIC_LABELS = Object.freeze({
  ENTERPRISE: "Enterprise plan",
  ACCOUNT_HELP: "Help with my account",
  BILLING: "Billing",
  OTHER: "Something else",
});

const LINE_BREAKS = /\r?\n/;
const NO_BUSINESS = "Not given";

function messageParagraphs(message) {
  return message
    .split(LINE_BREAKS)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** To the contact inbox; replying answers the sender (Reply-To). */
export function render(
  { name, email, business, topic, message, receivedAt },
  { originalRecipient },
) {
  const topicLabel = TOPIC_LABELS[topic] ?? topic;

  return {
    subject: subjectLine(`Contact form: ${topicLabel} from ${name}`),
    ...renderLayout({
      heading: "New contact form message",
      paragraphs: messageParagraphs(message),
      facts: [
        { label: "Name", value: name },
        { label: "Email", value: email },
        { label: "Business", value: business ?? NO_BUSINESS },
        { label: "Topic", value: topicLabel },
        { label: "Received", value: formatDate(receivedAt) },
      ],
      originalRecipient,
    }),
  };
}
