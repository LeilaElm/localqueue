import { NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { getPriceIdForPlan, getStripeClient } from "@/lib/stripe";
import type { ShopPlan } from "@/lib/supabase/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const checkoutSchema = z.object({
  plan: z.enum(["starter", "pro", "chain"]),
});

export async function POST(request: Request) {
  let payload: z.infer<typeof checkoutSchema>;
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      payload = checkoutSchema.parse(await request.json());
    } else {
      const formData = await request.formData();
      payload = checkoutSchema.parse({
        plan: formData.get("plan"),
      });
    }
  } catch {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const { data: shop, error: shopError } = await supabase
      .from("shops")
      .select("id, name, stripe_customer_id")
      .eq("owner_id", user.id)
      .single();

    if (shopError || !shop) {
      return NextResponse.json({ error: "SHOP_NOT_FOUND" }, { status: 404 });
    }

    const stripe = getStripeClient();
    let customerId = shop.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: shop.name,
        metadata: {
          shop_id: shop.id,
          owner_id: user.id,
        },
      });
      customerId = customer.id;

      await supabase
        .from("shops")
        .update({ stripe_customer_id: customerId })
        .eq("id", shop.id);
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const priceId = getPriceIdForPlan(payload.plan as ShopPlan);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard/settings?checkout=success`,
      cancel_url: `${appUrl}/dashboard/settings?checkout=cancel`,
      metadata: {
        shop_id: shop.id,
        plan: payload.plan,
      },
    });

    if (!session.url) {
      return NextResponse.json({ error: "STRIPE_SESSION_FAILED" }, { status: 500 });
    }

    if ((request.headers.get("content-type") ?? "").includes("application/json")) {
      return NextResponse.json({ ok: true, url: session.url });
    }

    return NextResponse.redirect(session.url, { status: 303 });
  } catch (error) {
    logger.error("stripe_checkout_unexpected_error", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
