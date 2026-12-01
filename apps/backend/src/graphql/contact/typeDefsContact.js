export const contactTypeDefs = `
  enum ContactTopic {
    ENTERPRISE
    ACCOUNT_HELP
    BILLING
    OTHER
  }

  input SubmitContactMessageInput {
    name: String!
    email: String!
    business: String
    topic: ContactTopic!
    message: String!
    website: String
  }

  type ContactMessageReceipt {
    receivedAt: DateTime!
  }

  extend type Mutation {
    submitContactMessage(input: SubmitContactMessageInput!): ContactMessageReceipt!
  }
`;
