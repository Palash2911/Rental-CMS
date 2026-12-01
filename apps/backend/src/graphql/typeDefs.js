// Every SDL string of the API, in the order the schema is built. Strings only: this module and
// everything it imports must stay free of resolvers, services, Prisma, config and side effects,
// because the frontend's GraphQL Code Generator loads it to type its operations
// (apps/frontend/codegen.ts). rootSchema.js pairs it with the resolvers.
import { activityLogTypeDefs } from "./activityLog/typeDefsActivityLog.js";
import { billingTypeDefs } from "./billing/typeDefsBilling.js";
import { contactTypeDefs } from "./contact/typeDefsContact.js";
import { houseTypeDefs } from "./house/typeDefsHouse.js";
import { invitationTypeDefs } from "./invitation/typeDefsInvitation.js";
import { issueTypeDefs } from "./issues/typeDefsIssues.js";
import { leaveRequestTypeDefs } from "./leaveRequest/typeDefsLeaveRequest.js";
import { memberTypeDefs } from "./member/typeDefsMember.js";
import { ownerAccountTypeDefs } from "./ownerAccount/typeDefsOwnerAccount.js";
import { receiptTypeDefs } from "./receipts/typeDefsReceipts.js";
import { tenancyExportTypeDefs } from "./tenancyExport/typeDefsTenancyExport.js";
import { tenantTypeDefs } from "./tenant/typeDefsTenant.js";
import { tenantAssignmentTypeDefs } from "./tenantAssignment/typeDefsTenantAssignment.js";
import { userTypeDefs } from "./user/typeDefsUser.js";

const baseTypeDefs = `
  type Query
  type Mutation

  type PageInfo {
    nextCursor: String
    hasNextPage: Boolean!
  }
`;

// The scalars' behaviour lives in lib/scalars.js (scalarResolvers).
const scalarTypeDefs = `
  scalar DateTime
  scalar Date
  scalar JSON
`;

export const typeDefs = Object.freeze([
  baseTypeDefs,
  scalarTypeDefs,
  userTypeDefs,
  ownerAccountTypeDefs,
  houseTypeDefs,
  tenantAssignmentTypeDefs,
  tenantTypeDefs,
  invitationTypeDefs,
  receiptTypeDefs,
  issueTypeDefs,
  billingTypeDefs,
  memberTypeDefs,
  leaveRequestTypeDefs,
  tenancyExportTypeDefs,
  activityLogTypeDefs,
  contactTypeDefs,
]);
