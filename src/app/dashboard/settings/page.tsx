import { redirect } from "next/navigation";

import { BILLING_PLANS } from "@/lib/stripe";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardSettingsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("name, slug, plan, stripe_customer_id, stripe_subscription_id")
    .eq("owner_id", user.id)
    .single();
  if (!shop) {
    redirect("/register");
  }

  return (
    <section className="space-y-4">
      <article className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-zinc-900">Commerce</h2>
        <p className="mt-2 text-sm text-zinc-600">Nom: {shop.name}</p>
        <p className="text-sm text-zinc-600">Slug public: {shop.slug}</p>
      </article>

      <article className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-zinc-900">Abonnement</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Plan actuel: <span className="font-medium">{shop.plan}</span>
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {Object.entries(BILLING_PLANS).map(([key, value]) => (
            <form
              key={key}
              action="/api/stripe/checkout"
              method="post"
              className="rounded-md border border-zinc-200 p-3"
            >
              <input type="hidden" name="plan" value={key} />
              <p className="text-sm font-semibold text-zinc-900">{value.label}</p>
              <p className="text-xs text-zinc-600">{value.amountEur} EUR / mois</p>
              <button
                type="submit"
                className="mt-2 w-full rounded-md bg-black px-2 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Choisir ce plan
              </button>
            </form>
          ))}
        </div>
        <form action="/api/stripe/portal" method="post">
          <button
            type="submit"
            className="mt-3 rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100"
          >
            Gerer mon abonnement
          </button>
        </form>
        <p className="mt-3 text-xs text-zinc-500">
          Customer: {shop.stripe_customer_id ?? "non configure"} | Subscription:{" "}
          {shop.stripe_subscription_id ?? "non configure"}
        </p>
      </article>
    </section>
  );
}
