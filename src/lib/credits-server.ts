import { clerkClient } from "@clerk/nextjs/server";
import { TEAM_MONTHLY_CREDITS } from "@/lib/catalog";
import { grantCredits } from "@/lib/credits";

export async function syncOrgCredits(orgId: string) {
  const subscription = await (await clerkClient()).billing.getOrganizationBillingSubscription(orgId);
  const team = subscription.subscriptionItems.find(item => (item.status === "active" || (item.status === "canceled" && !!item.periodEnd && item.periodEnd > Date.now())) && !item.isFreeTrial && item.plan?.slug === "team");
  if (!team || !team.periodStart) return false;
  await grantCredits(orgId, TEAM_MONTHLY_CREDITS, `team:${team.id}:${team.periodStart}`);
  return true;
}
