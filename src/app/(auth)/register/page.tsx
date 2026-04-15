import Link from "next/link";
import { redirect } from "next/navigation";

import { slugify } from "@/lib/slug";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type RegisterPageProps = {
  searchParams: {
    message?: string;
    error?: string;
  };
};

async function registerAction(formData: FormData) {
  "use server";

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const shopName = String(formData.get("shopName") ?? "").trim();

  if (!email || !shopName) {
    redirect(
      `/register?error=${encodeURIComponent("Nom du commerce et email requis.")}`,
    );
  }

  const rawSlug = slugify(shopName);
  if (!rawSlug) {
    redirect(`/register?error=${encodeURIComponent("Nom du commerce invalide.")}`);
  }

  const supabase = await createSupabaseServerClient();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const callbackUrl = new URL("/auth/callback", baseUrl);
  callbackUrl.searchParams.set("next", "/dashboard");

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: callbackUrl.toString(),
      shouldCreateUser: true,
      data: {
        shop_name: shopName,
        shop_slug_base: rawSlug,
      },
    },
  });

  if (error) {
    redirect(`/register?error=${encodeURIComponent(error.message)}`);
  }

  redirect(
    `/register?message=${encodeURIComponent("Inscription lancée. Vérifie ton email pour finaliser.")}`,
  );
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">
        Inscription commerçant
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        Crée ton accès LocalQueue et ton commerce sera initialisé automatiquement.
      </p>

      {searchParams.message ? (
        <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {searchParams.message}
        </p>
      ) : null}
      {searchParams.error ? (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {searchParams.error}
        </p>
      ) : null}

      <form action={registerAction} className="mt-6 space-y-4">
        <label className="block text-sm font-medium text-foreground" htmlFor="shopName">
          Nom du commerce
        </label>
        <input
          id="shopName"
          name="shopName"
          type="text"
          required
          maxLength={80}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 outline-none ring-0 focus:border-zinc-400"
          placeholder="Salon Leila"
        />

        <label className="block text-sm font-medium text-foreground" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="w-full rounded-md border border-zinc-300 px-3 py-2 outline-none ring-0 focus:border-zinc-400"
          placeholder="toi@commerce.fr"
        />

        <button
          type="submit"
          className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Créer mon accès
        </button>
      </form>

      <p className="mt-6 text-sm text-zinc-600">
        Déjà inscrit ?{" "}
        <Link className="font-medium text-foreground underline" href="/login">
          Se connecter
        </Link>
      </p>
    </main>
  );
}
