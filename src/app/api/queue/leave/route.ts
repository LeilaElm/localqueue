import { NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const leaveSchema = z.object({
  entryId: z.string().uuid(),
});

export async function POST(request: Request) {
  let payload: z.infer<typeof leaveSchema>;
  try {
    payload = leaveSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();

    const { data: entry } = await supabase
      .from("queue_entries")
      .select("id, shop_id, status")
      .eq("id", payload.entryId)
      .maybeSingle();

    if (!entry) {
      return NextResponse.json({ error: "ENTRY_NOT_FOUND" }, { status: 404 });
    }

    if (entry.status !== "waiting" && entry.status !== "called") {
      return NextResponse.json({ ok: true });
    }

    const { error: leaveError } = await supabase
      .from("queue_entries")
      .update({ status: "left", done_at: new Date().toISOString() })
      .eq("id", entry.id)
      .eq("shop_id", entry.shop_id);

    if (leaveError) {
      return NextResponse.json({ error: "LEAVE_UPDATE_FAILED" }, { status: 500 });
    }

    const { data: activeEntries } = await supabase
      .from("queue_entries")
      .select("id")
      .eq("shop_id", entry.shop_id)
      .in("status", ["waiting", "called"])
      .order("position", { ascending: true });

    for (let i = 0; i < (activeEntries?.length ?? 0); i += 1) {
      const row = activeEntries?.[i];
      if (!row) continue;

      const { error: reindexError } = await supabase
        .from("queue_entries")
        .update({ position: i + 1 })
        .eq("id", row.id)
        .eq("shop_id", entry.shop_id);

      if (reindexError) {
        logger.warn("queue_leave_reindex_failed", {
          entryId: row.id,
          reason: reindexError.message,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error("queue_leave_unexpected_error", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
