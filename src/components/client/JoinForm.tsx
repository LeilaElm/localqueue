"use client";

import { useState } from "react";

import { TicketView } from "@/components/client/TicketView";

type ServiceItem = {
  id: string;
  name: string;
  durationMinutes: number;
};

type JoinFormProps = {
  shopId: string;
  shopSlug: string;
  shopName: string;
  services: ServiceItem[];
};

type JoinResponse = {
  ok: true;
  entry: {
    id: string;
    position: number;
  };
  estimatedMinutes: number;
};

export function JoinForm({ shopId, shopSlug, shopName, services }: JoinFormProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [ticket, setTicket] = useState<{
    entryId: string;
    position: number;
    estimatedMinutes: number;
    serviceName: string;
    customerName: string;
  } | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    try {
      const response = await fetch("/api/queue/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopSlug,
          serviceId,
          customerName,
          customerPhone,
        }),
      });

      if (!response.ok) {
        const body = (await response.json()) as { message?: string };
        setError(body.message ?? "Impossible de rejoindre la file.");
        return;
      }

      const body = (await response.json()) as JoinResponse;
      const selectedService = services.find((service) => service.id === serviceId);

      setTicket({
        entryId: body.entry.id,
        position: body.entry.position,
        estimatedMinutes: body.estimatedMinutes,
        serviceName: selectedService?.name ?? "Service",
        customerName,
      });
    } catch {
      setError("Erreur reseau, merci de reessayer.");
    } finally {
      setIsPending(false);
    }
  }

  if (ticket) {
    return (
      <TicketView
        entryId={ticket.entryId}
        shopId={shopId}
        customerName={ticket.customerName}
        serviceName={ticket.serviceName}
        initialPosition={ticket.position}
        estimatedMinutes={ticket.estimatedMinutes}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-zinc-900">Rejoindre la file</h2>
      <p className="text-sm text-zinc-600">{shopName}</p>

      <div>
        <label htmlFor="customerName" className="mb-1 block text-sm font-medium text-zinc-900">
          Prenom
        </label>
        <input
          id="customerName"
          required
          maxLength={80}
          value={customerName}
          onChange={(event) => setCustomerName(event.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-400"
        />
      </div>

      <div>
        <label htmlFor="customerPhone" className="mb-1 block text-sm font-medium text-zinc-900">
          Telephone (optionnel)
        </label>
        <input
          id="customerPhone"
          value={customerPhone}
          onChange={(event) => setCustomerPhone(event.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-400"
          placeholder="+33600000000"
        />
      </div>

      <div>
        <label htmlFor="serviceId" className="mb-1 block text-sm font-medium text-zinc-900">
          Service
        </label>
        <select
          id="serviceId"
          required
          value={serviceId}
          onChange={(event) => setServiceId(event.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-400"
        >
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} ({service.durationMinutes} min)
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={isPending || !serviceId}
        className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Ajout..." : "Prendre un ticket"}
      </button>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
