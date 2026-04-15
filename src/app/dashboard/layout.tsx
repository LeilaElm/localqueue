import Link from "next/link";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("name")
    .eq("owner_id", user.id)
    .maybeSingle();

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-xs text-zinc-500">LocalQueue</p>
            <h1 className="text-lg font-semibold text-zinc-900">
              {shop?.name ?? "Dashboard"}
            </h1>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/dashboard" className="text-zinc-700 hover:text-zinc-900">
              File
            </Link>
            <Link href="/dashboard/stats" className="text-zinc-700 hover:text-zinc-900">
              Stats
            </Link>
            <Link href="/dashboard/qrcode" className="text-zinc-700 hover:text-zinc-900">
              QR code
            </Link>
            <Link href="/dashboard/settings" className="text-zinc-700 hover:text-zinc-900">
              Parametres
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-6">{children}</main>
    </div>
  );
}
