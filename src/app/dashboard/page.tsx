import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { QueueList } from "@/components/queue/QueueList";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function toggleQueueAction(formData: FormData) {
  "use server";

  const nextIsOpen = String(formData.get("nextIsOpen")) === "true";

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  await supabase
    .from("shops")
    .update({ is_open: nextIsOpen })
    .eq("owner_id", user.id);

  revalidatePath("/dashboard");
}

export default async function DashboardQueuePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("id, is_open")
    .eq("owner_id", user.id)
    .single();
  if (!shop) {
    redirect("/register");
  }

  const { count: waitingCount } = await supabase
    .from("queue_entries")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shop.id)
    .in("status", ["waiting", "called"]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">File en temps reel</h2>
          <p className="text-sm text-zinc-600">
            Etat: {shop.is_open ? "Ouverte" : "Fermee"} -{" "}
            {waitingCount ?? 0} client(s) actif(s)
          </p>
        </div>
        <form action={toggleQueueAction}>
          <input type="hidden" name="nextIsOpen" value={shop.is_open ? "false" : "true"} />
          <button
            type="submit"
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            {shop.is_open ? "Fermer la file" : "Ouvrir la file"}
          </button>
        </form>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <QueueList shopId={shop.id} />
      </div>
    </section>
  );
}
