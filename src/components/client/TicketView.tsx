"use client";

import { useEffect, useMemo, useState } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type TicketViewProps = {
  entryId: string;
  shopId: string;
  customerName: string;
  serviceName: string;
  initialPosition: number;
  estimatedMinutes: number;
};

export function TicketView({
  entryId,
  shopId,
  customerName,
  serviceName,
  initialPosition,
  estimatedMinutes,
}: TicketViewProps) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [position, setPosition] = useState<number>(initialPosition);
  const [status, setStatus] = useState<"waiting" | "called" | "done" | "left">("waiting");
  const [isLeaving, setIsLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel(`client-ticket-${entryId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "queue_entries",
          filter: `shop_id=eq.${shopId}`,
        },
        async () => {
          const { data } = await supabase
            .from("queue_entries")
            .select("id, position, status")
            .eq("id", entryId)
            .maybeSingle();

          if (data) {
            setPosition(data.position);
            setStatus(data.status);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [entryId, shopId, supabase]);

  async function leaveQueue() {
    setIsLeaving(true);
    setLeaveError(null);

    try {
      const response = await fetch("/api/queue/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId }),
      });
      if (!response.ok) {
        setLeaveError("Impossible de quitter la file.");
        return;
      }
      setStatus("left");
    } catch {
      setLeaveError("Erreur reseau.");
    } finally {
      setIsLeaving(false);
    }
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <h3 className="text-lg font-semibold text-zinc-900">Ton ticket</h3>
      <p className="mt-2 text-sm text-zinc-600">Client: {customerName}</p>
      <p className="text-sm text-zinc-600">Service: {serviceName}</p>
      <p className="mt-3 text-2xl font-bold text-zinc-900">Position #{position}</p>
      <p className="text-sm text-zinc-600">Attente estimee: ~{estimatedMinutes} min</p>
      <p className="mt-1 text-sm text-zinc-600">Statut: {status}</p>

      <button
        type="button"
        onClick={leaveQueue}
        disabled={isLeaving || status === "left" || status === "done"}
        className="mt-4 w-full rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLeaving ? "Sortie..." : "Quitter la file"}
      </button>
      {leaveError ? <p className="mt-2 text-xs text-red-600">{leaveError}</p> : null}
    </div>
  );
}
