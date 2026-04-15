"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { QueueItem } from "@/components/queue/QueueItem";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

type QueueEntryRow = Database["public"]["Tables"]["queue_entries"]["Row"];

type QueueListEntry = {
  id: string;
  customerName: string;
  customerPhone: string | null;
  serviceName: string | null;
  position: number;
  status: QueueEntryRow["status"];
};

type QueueListProps = {
  shopId: string;
};

export function QueueList({ shopId }: QueueListProps) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [entries, setEntries] = useState<QueueListEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshEntries = useCallback(async () => {
    setError(null);
    const { data, error: queryError } = await supabase
      .from("queue_entries")
      .select("id, customer_name, customer_phone, position, status, services(name)")
      .eq("shop_id", shopId)
      .in("status", ["waiting", "called"])
      .order("position", { ascending: true });

    if (queryError) {
      setError("Impossible de charger la file.");
      return;
    }

    const mapped: QueueListEntry[] =
      data?.map((entry) => ({
        id: entry.id,
        customerName: entry.customer_name,
        customerPhone: entry.customer_phone,
        serviceName:
          entry.services && !Array.isArray(entry.services) ? entry.services.name : null,
        position: entry.position,
        status: entry.status,
      })) ?? [];

    setEntries(mapped);
  }, [shopId, supabase]);

  useEffect(() => {
    let isMounted = true;

    (async () => {
      await refreshEntries();
      if (isMounted) {
        setIsLoading(false);
      }
    })();

    const channel = supabase
      .channel(`queue-${shopId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "queue_entries",
          filter: `shop_id=eq.${shopId}`,
        },
        () => {
          void refreshEntries();
        },
      )
      .subscribe();

    return () => {
      isMounted = false;
      void supabase.removeChannel(channel);
    };
  }, [shopId, refreshEntries, supabase]);

  if (isLoading) {
    return <p className="text-sm text-zinc-600">Chargement de la file...</p>;
  }

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  if (!entries.length) {
    return <p className="text-sm text-zinc-600">Aucun client en attente.</p>;
  }

  return (
    <ul className="space-y-2">
      {entries.map((entry) => (
        <QueueItem
          key={entry.id}
          id={entry.id}
          customerName={entry.customerName}
          customerPhone={entry.customerPhone}
          serviceName={entry.serviceName}
          position={entry.position}
          status={entry.status}
        />
      ))}
    </ul>
  );
}
