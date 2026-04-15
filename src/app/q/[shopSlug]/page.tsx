import { notFound } from "next/navigation";

import { JoinForm } from "@/components/client/JoinForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type QueuePublicPageProps = {
  params: {
    shopSlug: string;
  };
};

export default async function QueuePublicPage({ params }: QueuePublicPageProps) {
  if (!/^[a-z0-9-]{1,50}$/.test(params.shopSlug)) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, slug, is_open")
    .eq("slug", params.shopSlug)
    .maybeSingle();

  if (!shop) {
    notFound();
  }

  const { data: services } = await supabase
    .from("services")
    .select("id, name, duration_minutes")
    .eq("shop_id", shop.id)
    .eq("is_active", true)
    .order("name", { ascending: true });

  const mappedServices =
    services?.map((service) => ({
      id: service.id,
      name: service.name,
      durationMinutes: service.duration_minutes,
    })) ?? [];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
      <h1 className="text-xl font-semibold text-zinc-900">{shop.name}</h1>
      <p className="mt-1 text-sm text-zinc-600">
        File {shop.is_open ? "ouverte" : "fermee"} - ticket mobile
      </p>

      <div className="mt-4">
        {shop.is_open ? (
          mappedServices.length ? (
            <JoinForm
              shopId={shop.id}
              shopSlug={shop.slug}
              shopName={shop.name}
              services={mappedServices}
            />
          ) : (
            <p className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
              Aucun service actif pour le moment.
            </p>
          )
        ) : (
          <p className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
            La file est actuellement fermee.
          </p>
        )}
      </div>
    </main>
  );
}
