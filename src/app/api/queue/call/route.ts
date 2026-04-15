import { NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sendCallSms } from "@/lib/twilio";

const callSchema = z.object({
  queueEntryId: z.string().uuid(),
});

export async function POST(request: Request) {
  let payload: z.infer<typeof callSchema>;
  try {
    payload = callSchema.parse(await request.json());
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

    const { data: shop } = await supabase
      .from("shops")
      .select("id, name")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!shop) {
      return NextResponse.json({ error: "SHOP_NOT_FOUND" }, { status: 404 });
    }

    const { data: entry } = await supabase
      .from("queue_entries")
      .select("id, status, customer_phone")
      .eq("id", payload.queueEntryId)
      .eq("shop_id", shop.id)
      .maybeSingle();

    if (!entry) {
      return NextResponse.json({ error: "ENTRY_NOT_FOUND" }, { status: 404 });
    }
    if (entry.status === "done" || entry.status === "left") {
      return NextResponse.json({ error: "ENTRY_NOT_CALLABLE" }, { status: 400 });
    }

    const { error: updateError } = await supabase
      .from("queue_entries")
      .update({
        status: "called",
        called_at: new Date().toISOString(),
      })
      .eq("id", entry.id)
      .eq("shop_id", shop.id);

    if (updateError) {
      logger.error("queue_call_update_failed", { reason: updateError.message });
      return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 });
    }

    if (entry.customer_phone) {
      void sendCallSms({
        to: entry.customer_phone,
        shopName: shop.name,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error("queue_call_unexpected_error", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
