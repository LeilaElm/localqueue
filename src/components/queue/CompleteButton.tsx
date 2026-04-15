"use client";

import { useState } from "react";

type CompleteButtonProps = {
  queueEntryId: string;
  disabled?: boolean;
  onCompleted?: () => void;
};

export function CompleteButton({
  queueEntryId,
  disabled = false,
  onCompleted,
}: CompleteButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleComplete() {
    setIsPending(true);
    setError(null);
    try {
      const response = await fetch("/api/queue/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queueEntryId }),
      });

      if (!response.ok) {
        setError("Action impossible.");
        return;
      }
      onCompleted?.();
    } catch {
      setError("Erreur reseau.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={disabled || isPending}
        onClick={handleComplete}
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Validation..." : "Terminer"}
      </button>
      {error ? <span className="text-[11px] text-red-600">{error}</span> : null}
    </div>
  );
}
