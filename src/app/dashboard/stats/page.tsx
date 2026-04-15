import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

function getTodayBounds() {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export default async function DashboardStatsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("id")
    .eq("owner_id", user.id)
    .single();
  if (!shop) {
    redirect("/register");
  }

  const { startIso, endIso } = getTodayBounds();
  const { data: entries } = await supabase
    .from("queue_entries")
    .select("status, joined_at, called_at, done_at")
    .eq("shop_id", shop.id)
    .gte("joined_at", startIso)
    .lt("joined_at", endIso);

  const total = entries?.length ?? 0;
  const present = entries?.filter((row) => row.status === "waiting" || row.status === "called")
    .length ?? 0;
  const abandoned = entries?.filter((row) => row.status === "left").length ?? 0;
  const completedEntries = entries?.filter((row) => row.status === "done") ?? [];

  const averageWaitMinutes = completedEntries.length
    ? Math.round(
        completedEntries.reduce((acc, row) => {
          if (!row.done_at || !row.joined_at) return acc;
          const done = new Date(row.done_at).getTime();
          const joined = new Date(row.joined_at).getTime();
          return acc + Math.max(0, done - joined);
        }, 0) /
          completedEntries.length /
          60000,
      )
    : 0;

  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <article className="rounded-lg border border-zinc-200 bg-white p-4">
        <p className="text-sm text-zinc-500">Total aujourd&apos;hui</p>
        <p className="mt-2 text-2xl font-semibold text-zinc-900">{total}</p>
      </article>
      <article className="rounded-lg border border-zinc-200 bg-white p-4">
        <p className="text-sm text-zinc-500">Presents</p>
        <p className="mt-2 text-2xl font-semibold text-zinc-900">{present}</p>
      </article>
      <article className="rounded-lg border border-zinc-200 bg-white p-4">
        <p className="text-sm text-zinc-500">Abandon</p>
        <p className="mt-2 text-2xl font-semibold text-zinc-900">{abandoned}</p>
      </article>
      <article className="rounded-lg border border-zinc-200 bg-white p-4">
        <p className="text-sm text-zinc-500">Temps moyen</p>
        <p className="mt-2 text-2xl font-semibold text-zinc-900">{averageWaitMinutes} min</p>
      </article>
    </section>
  );
}
