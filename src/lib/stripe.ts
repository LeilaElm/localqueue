import Stripe from "stripe";

import type { ShopPlan } from "@/lib/supabase/types";

export const BILLING_PLANS = {
  starter: { label: "Starter", amountEur: 19 },
  pro: { label: "Pro", amountEur: 49 },
  chain: { label: "Chain", amountEur: 79 },
} as const satisfies Record<ShopPlan, { label: string; amountEur: number }>;

function getStripeSecretKey() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing Stripe environment variable: STRIPE_SECRET_KEY.");
  }
  return secretKey;
}

let stripeClient: Stripe | null = null;

/**
 * Returns a singleton Stripe server client.
 */
export function getStripeClient(): Stripe {
  if (!stripeClient) {
    stripeClient = new Stripe(getStripeSecretKey(), {
      apiVersion: "2026-03-25.dahlia",
    });
  }
  return stripeClient;
}

/**
 * Resolves Stripe price id from LocalQueue plan.
 */
export function getPriceIdForPlan(plan: ShopPlan): string {
  const byPlan: Record<ShopPlan, string | undefined> = {
    starter: process.env.STRIPE_PRICE_STARTER,
    pro: process.env.STRIPE_PRICE_PRO,
    chain: process.env.STRIPE_PRICE_CHAIN,
  };
  const priceId = byPlan[plan];
  if (!priceId) {
    throw new Error(`Missing Stripe price id for plan "${plan}".`);
  }
  return priceId;
}

/**
 * Maps Stripe price id to LocalQueue plan.
 */
export function getPlanFromPriceId(priceId: string): ShopPlan | null {
  const mapping: Record<string, ShopPlan> = {};
  if (process.env.STRIPE_PRICE_STARTER) {
    mapping[process.env.STRIPE_PRICE_STARTER] = "starter";
  }
  if (process.env.STRIPE_PRICE_PRO) {
    mapping[process.env.STRIPE_PRICE_PRO] = "pro";
  }
  if (process.env.STRIPE_PRICE_CHAIN) {
    mapping[process.env.STRIPE_PRICE_CHAIN] = "chain";
  }
  return mapping[priceId] ?? null;
}
