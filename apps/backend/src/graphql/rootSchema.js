import { createSchema } from "graphql-yoga";

import { scalarResolvers } from "../lib/scalars.js";
import { activityLogResolvers } from "./activityLog/resolversActivityLog.js";
import { billingResolvers } from "./billing/resolversBilling.js";
import { contactResolvers } from "./contact/resolversContact.js";
import { houseResolvers } from "./house/resolversHouse.js";
import { invitationResolvers } from "./invitation/resolversInvitation.js";
import { issueResolvers } from "./issues/resolversIssues.js";
import { leaveRequestResolvers } from "./leaveRequest/resolversLeaveRequest.js";
import { memberResolvers } from "./member/resolversMember.js";
import { ownerAccountResolvers } from "./ownerAccount/resolversOwnerAccount.js";
import { receiptResolvers } from "./receipts/resolversReceipts.js";
import { tenancyExportResolvers } from "./tenancyExport/resolversTenancyExport.js";
import { tenantResolvers } from "./tenant/resolversTenant.js";
import { tenantAssignmentResolvers } from "./tenantAssignment/resolversTenantAssignment.js";
import { typeDefs } from "./typeDefs.js";
import { userResolvers } from "./user/resolversUser.js";

export const schema = createSchema({
  typeDefs: [...typeDefs],
  resolvers: [
    scalarResolvers,
    userResolvers,
    ownerAccountResolvers,
    houseResolvers,
    tenantResolvers,
    tenantAssignmentResolvers,
    invitationResolvers,
    receiptResolvers,
    issueResolvers,
    billingResolvers,
    memberResolvers,
    leaveRequestResolvers,
    tenancyExportResolvers,
    activityLogResolvers,
    contactResolvers,
  ],
});
