"use client";

import { useState } from "react";

type CallButtonProps = {
  queueEntryId: string;
  disabled?: boolean;
  onCalled?: () => void;
};

export function CallButton({ queueEntryId, disabled = false, onCalled }: CallButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCall() {
    setIsPending(true);
    setError(null);
    try {
      const response = await fetch("/api/queue/call", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ queueEntryId }),
      });

      if (!response.ok) {
        setError("Appel impossible.");
        return;
      }

      onCalled?.();
    } catch {
      setError("Erreur reseau lors de l'appel.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={disabled || isPending}
        onClick={handleCall}
        className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
      >
        {isPending ? "Appel..." : "Appeler"}
      </button>
      {error ? <span className="text-[11px] text-red-600">{error}</span> : null}
    </div>
  );
}
