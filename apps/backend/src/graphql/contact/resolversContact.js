import { validate } from "../../lib/validate.js";
import { submitContactMessageSchema } from "./schemasContact.js";
import * as contactService from "./serviceContact.js";

export const contactResolvers = {
  Mutation: {
    // Public: visitors are not signed in, so no guard runs. The request-level rate limits,
    // including the per-IP contact bucket, are the only gate.
    submitContactMessage: async (_parent, args, context) => {
      const { input } = validate(submitContactMessageSchema, args);
      return contactService.submitContactMessage(context, input);
    },
  },
};
