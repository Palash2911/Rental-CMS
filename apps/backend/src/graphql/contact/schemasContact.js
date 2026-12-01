import { z } from "zod";

import { ContactTopic } from "../../generated/prisma/enums.ts";
import { normalisedEmailSchema } from "../invitation/schemasInvitation.js";

const NAME_MAX_LENGTH = 100;
const BUSINESS_MAX_LENGTH = 100;
const MESSAGE_MAX_LENGTH = 5000;
const WEBSITE_MAX_LENGTH = 2048;

export const submitContactMessageSchema = z.object({
  input: z.object({
    name: z.string().trim().min(1).max(NAME_MAX_LENGTH),
    email: normalisedEmailSchema,
    business: z.string().trim().min(1).max(BUSINESS_MAX_LENGTH).nullish(),
    topic: z.enum(Object.values(ContactTopic)),
    message: z.string().trim().min(1).max(MESSAGE_MAX_LENGTH),
    // Honeypot: hidden from people, so only bots fill it in.
    website: z.string().max(WEBSITE_MAX_LENGTH).nullish(),
  }),
});
