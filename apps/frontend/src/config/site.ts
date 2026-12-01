/**
 * Site-wide facts shown on the marketing pages.
 *
 * The plan names, tenant limits and prices duplicate apps/backend/src/lib/plans.js (PLANS,
 * TRIAL_PERIOD_DAYS), which is what Stripe actually charges. Change both together.
 */

export type BillingInterval = "month" | "year";

export type Plan = {
  id: "starter" | "growth" | "pro" | "enterprise";
  name: string;
  /** Shown under the name, for example "Up to 8 active tenants". */
  tenantLimitLabel: string;
  /** GST-inclusive prices in Australian cents, or null for custom pricing. */
  amounts: Record<BillingInterval, number> | null;
  mostPopular: boolean;
  features: readonly string[];
};

const STANDARD_FEATURES = [
  "Receipts with file uploads",
  "Issue tracking",
  "Leases, leave requests and notice",
  "Up to 10 team members",
] as const;

export const plans: readonly Plan[] = [
  {
    id: "starter",
    name: "Starter",
    tenantLimitLabel: "Up to 8 active tenants",
    amounts: { month: 1900, year: 20900 },
    mostPopular: false,
    features: STANDARD_FEATURES,
  },
  {
    id: "growth",
    name: "Growth",
    tenantLimitLabel: "Up to 26 active tenants",
    amounts: { month: 3900, year: 42900 },
    mostPopular: true,
    features: STANDARD_FEATURES,
  },
  {
    id: "pro",
    name: "Pro",
    tenantLimitLabel: "Up to 80 active tenants",
    amounts: { month: 8900, year: 97900 },
    mostPopular: false,
    features: STANDARD_FEATURES,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tenantLimitLabel: "More than 80 tenants",
    amounts: null,
    mostPopular: false,
    features: ["Everything in Pro", "No tenant limit", "Billed by invoice", "Set up with our team"],
  },
];

export const site = {
  name: "Rentara",
  tagline: "All your rentals, in one calm place.",
  description:
    "Houses, leases, rent receipts and repairs in one dashboard, so you stop chasing texts and spreadsheets.",
  footerTagline: "Houses, tenants, rent and repairs in one calm place.",
  trialDays: 7,
  /** The product tour video URL. Null until the video exists; the tour then shows "coming soon". */
  productTourVideoSrc: null as string | null,
  /** Shown on the contact page only when set. */
  supportEmail: null as string | null,
  /** The usual reply time, for example "Within one business day". Shown only when set. */
  replyTime: null as string | null,
} as const;

/** "A$19" for 1900 cents, "A$19.50" for 1950. */
export function formatPlanPrice(cents: number): string {
  const fractionDigits = cents % 100 === 0 ? 0 : 2;
  const dollars = (cents / 100).toLocaleString("en-AU", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return `A$${dollars}`;
}
