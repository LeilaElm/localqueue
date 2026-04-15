import { CallButton } from "@/components/queue/CallButton";
import { CompleteButton } from "@/components/queue/CompleteButton";

type QueueItemProps = {
  id: string;
  customerName: string;
  customerPhone: string | null;
  serviceName: string | null;
  position: number;
  status: "waiting" | "called" | "done" | "left";
};

function statusLabel(status: QueueItemProps["status"]) {
  switch (status) {
    case "waiting":
      return "En attente";
    case "called":
      return "Appele";
    case "done":
      return "Termine";
    case "left":
      return "Parti";
    default:
      return status;
  }
}

export function QueueItem({
  id,
  customerName,
  customerPhone,
  serviceName,
  position,
  status,
}: QueueItemProps) {
  return (
    <li className="flex items-center justify-between rounded-md border border-zinc-200 bg-white p-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-zinc-900">
          #{position} - {customerName}
        </p>
        <p className="truncate text-xs text-zinc-600">
          {serviceName ?? "Service non defini"}
          {customerPhone ? ` - ${customerPhone}` : ""}
        </p>
        <p className="mt-1 text-xs text-zinc-500">{statusLabel(status)}</p>
      </div>

      <div className="flex items-center gap-2">
        <CallButton queueEntryId={id} disabled={status !== "waiting"} />
        <CompleteButton queueEntryId={id} disabled={status === "done" || status === "left"} />
      </div>
    </li>
  );
}
