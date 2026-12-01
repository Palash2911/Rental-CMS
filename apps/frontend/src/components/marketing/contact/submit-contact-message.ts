import { graphql } from "@/lib/graphql/generated";

export const SubmitContactMessageMutation = graphql(`
  mutation SubmitContactMessage($input: SubmitContactMessageInput!) {
    submitContactMessage(input: $input) {
      receivedAt
    }
  }
`);
