import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sendJoinSms } from "@/lib/twilio";

const joinSchema = z.object({
  shopSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{1,50}$/),
  serviceId: z.string().uuid(),
  customerName: z.string().trim().min(1).max(80),
  customerPhone: z.string().trim().min(6).max(25).optional().or(z.literal("")),
});

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const rate = checkRateLimit({
    key: `queue_join:${ip}`,
    limit: 3,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMIT_EXCEEDED", message: "Trop de tentatives, reessaye plus tard." },
      { status: 429 },
    );
  }

  let payload: z.infer<typeof joinSchema>;
  try {
    const json = await request.json();
    payload = joinSchema.parse(json);
  } catch {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", message: "Donnees invalides." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();

    const { data: shop } = await supabase
      .from("shops")
      .select("id, name, is_open")
      .eq("slug", payload.shopSlug)
      .maybeSingle();

    if (!shop) {
      return NextResponse.json({ error: "SHOP_NOT_FOUND" }, { status: 404 });
    }
    if (!shop.is_open) {
      return NextResponse.json({ error: "QUEUE_CLOSED" }, { status: 403 });
    }

    const { data: service } = await supabase
      .from("services")
      .select("id, duration_minutes, is_active")
      .eq("id", payload.serviceId)
      .eq("shop_id", shop.id)
      .maybeSingle();

    if (!service || !service.is_active) {
      return NextResponse.json({ error: "SERVICE_NOT_AVAILABLE" }, { status: 400 });
    }

    const phone = payload.customerPhone?.trim() || null;
    let inserted:
      | {
          id: string;
          position: number;
          status: "waiting" | "called" | "done" | "left";
        }
      | null = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data: activeEntries } = await supabase
        .from("queue_entries")
        .select("position")
        .eq("shop_id", shop.id)
        .in("status", ["waiting", "called"])
        .order("position", { ascending: false })
        .limit(1);

      const nextPosition = (activeEntries?.[0]?.position ?? 0) + 1;
      const { data, error: insertError } = await supabase
        .from("queue_entries")
        .insert({
          shop_id: shop.id,
          service_id: service.id,
          customer_name: payload.customerName,
          customer_phone: phone,
          position: nextPosition,
          status: "waiting",
        })
        .select("id, position, status")
        .single();

      if (!insertError && data) {
        inserted = data;
        break;
      }

      if (insertError?.code !== "23505") {
        logger.error("queue_join_insert_failed", {
          reason: insertError?.message,
          code: insertError?.code,
        });
        return NextResponse.json({ error: "INSERT_FAILED" }, { status: 500 });
      }
    }

    if (!inserted) {
      return NextResponse.json({ error: "QUEUE_BUSY_RETRY" }, { status: 409 });
    }

    const estimatedMinutes = Math.max(
      0,
      (inserted.position - 1) * service.duration_minutes,
    );

    if (phone) {
      void sendJoinSms({
        to: phone,
        customerName: payload.customerName,
        position: inserted.position,
        shopName: shop.name,
        estimatedMinutes,
      });
    }

    return NextResponse.json({
      ok: true,
      entry: inserted,
      estimatedMinutes,
    });
  } catch (error) {
    logger.error("queue_join_unexpected_error", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
