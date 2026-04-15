import { NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const completeSchema = z.object({
  queueEntryId: z.string().uuid(),
});

export async function POST(request: Request) {
  let payload: z.infer<typeof completeSchema>;
  try {
    payload = completeSchema.parse(await request.json());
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
      .select("id")
      .eq("owner_id", user.id)
      .single();
    if (!shop) {
      return NextResponse.json({ error: "SHOP_NOT_FOUND" }, { status: 404 });
    }

    const { data: entry } = await supabase
      .from("queue_entries")
      .select("id, status")
      .eq("id", payload.queueEntryId)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (!entry) {
      return NextResponse.json({ error: "ENTRY_NOT_FOUND" }, { status: 404 });
    }

    if (entry.status !== "done" && entry.status !== "left") {
      const { error: doneError } = await supabase
        .from("queue_entries")
        .update({
          status: "done",
          done_at: new Date().toISOString(),
        })
        .eq("id", entry.id)
        .eq("shop_id", shop.id);

      if (doneError) {
        return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 });
      }
    }

    const { data: activeEntries, error: listError } = await supabase
      .from("queue_entries")
      .select("id")
      .eq("shop_id", shop.id)
      .in("status", ["waiting", "called"])
      .order("position", { ascending: true });

    if (listError) {
      return NextResponse.json({ error: "REINDEX_LIST_FAILED" }, { status: 500 });
    }

    for (let index = 0; index < (activeEntries?.length ?? 0); index += 1) {
      const row = activeEntries?.[index];
      if (!row) continue;
      const position = index + 1;
      const { error: posError } = await supabase
        .from("queue_entries")
        .update({ position })
        .eq("id", row.id)
        .eq("shop_id", shop.id);

      if (posError) {
        logger.warn("queue_complete_position_reindex_failed", {
          entryId: row.id,
          reason: posError.message,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error("queue_complete_unexpected_error", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
