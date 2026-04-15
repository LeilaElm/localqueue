import { redirect } from "next/navigation";

import { QRCodeDisplay } from "@/components/qr/QRCodeDisplay";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardQrCodePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("name, slug")
    .eq("owner_id", user.id)
    .single();
  if (!shop) {
    redirect("/register");
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const queueUrl = `${appUrl}/q/${shop.slug}`;

  return (
    <section className="space-y-4">
      <article className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-zinc-900">QR Code client</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Les clients scannent ce QR code pour rejoindre la file de {shop.name}.
        </p>
        <p className="mt-2 rounded-md bg-zinc-100 px-2 py-1 font-mono text-xs text-zinc-700">
          {queueUrl}
        </p>
      </article>

      <QRCodeDisplay value={queueUrl} title="Apercu du QR code" />
    </section>
  );
}
