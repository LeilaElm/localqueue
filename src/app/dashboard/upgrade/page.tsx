import { redirect } from "next/navigation";

import { BILLING_PLANS } from "@/lib/stripe";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardUpgradePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("plan")
    .eq("owner_id", user.id)
    .maybeSingle();

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4">
      <article className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-xl font-semibold text-zinc-900">Abonnement requis</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Ton abonnement actuel ne permet plus l&apos;acces au dashboard complet. Choisis un plan
          pour reactiver LocalQueue.
        </p>
      </article>

      <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries(BILLING_PLANS).map(([planKey, plan]) => (
          <form
            key={planKey}
            action="/api/stripe/checkout"
            method="post"
            className="rounded-lg border border-zinc-200 bg-white p-4"
          >
            <input type="hidden" name="plan" value={planKey} />
            <p className="text-base font-semibold text-zinc-900">{plan.label}</p>
            <p className="text-sm text-zinc-600">{plan.amountEur} EUR/mois</p>
            <button
              type="submit"
              className="mt-3 w-full rounded-md bg-black px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Choisir {plan.label}
            </button>
          </form>
        ))}
      </div>

      <p className="text-sm text-zinc-600">Plan actuel: {shop?.plan ?? "starter"}</p>
    </section>
  );
}
