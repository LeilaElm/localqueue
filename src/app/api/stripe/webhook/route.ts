import Stripe from "stripe";
import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { getPlanFromPriceId, getStripeClient } from "@/lib/stripe";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { ShopPlan } from "@/lib/supabase/types";

async function updateShopPlanByCustomerId(input: {
  customerId: string;
  plan: ShopPlan;
  subscriptionId?: string | null;
}) {
  const supabase = await createSupabaseServiceRoleClient();
  const updatePayload: {
    plan: ShopPlan;
    stripe_subscription_id?: string | null;
  } = { plan: input.plan };

  if (typeof input.subscriptionId !== "undefined") {
    updatePayload.stripe_subscription_id = input.subscriptionId;
  }

  const { error } = await supabase
    .from("shops")
    .update(updatePayload)
    .eq("stripe_customer_id", input.customerId);

  if (error) {
    logger.error("stripe_webhook_shop_update_failed", {
      customerId: input.customerId,
      reason: error.message,
    });
  }
}

function getSubscriptionPlan(subscription: Stripe.Subscription): ShopPlan | null {
  const priceId = subscription.items.data[0]?.price?.id;
  if (!priceId) {
    return null;
  }
  return getPlanFromPriceId(priceId);
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "MISSING_WEBHOOK_CONFIG" }, { status: 400 });
  }

  const body = await request.text();
  const stripe = getStripeClient();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    logger.error("stripe_webhook_signature_failed", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const customerId =
          typeof session.customer === "string" ? session.customer : session.customer?.id;
        if (!customerId) break;

        const metadataPlan = session.metadata?.plan;
        const plan =
          metadataPlan === "starter" || metadataPlan === "pro" || metadataPlan === "chain"
            ? metadataPlan
            : "starter";
        await updateShopPlanByCustomerId({
          customerId,
          plan,
          subscriptionId:
            typeof session.subscription === "string" ? session.subscription : null,
        });
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const subscription = event.data.object as Stripe.Subscription;
        const plan = getSubscriptionPlan(subscription);
        if (!plan) break;
        await updateShopPlanByCustomerId({
          customerId: String(subscription.customer),
          plan,
          subscriptionId: subscription.id,
        });
        break;
      }
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await updateShopPlanByCustomerId({
          customerId: String(subscription.customer),
          plan: "starter",
          subscriptionId: null,
        });
        break;
      }
      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error("stripe_webhook_processing_error", {
      reason: error instanceof Error ? error.message : "unknown_error",
      eventType: event.type,
    });
    return NextResponse.json({ error: "WEBHOOK_PROCESSING_FAILED" }, { status: 500 });
  }
}
