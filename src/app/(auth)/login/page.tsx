import Link from "next/link";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

type LoginPageProps = {
  searchParams: {
    next?: string;
    message?: string;
    error?: string;
  };
};

async function loginAction(formData: FormData) {
  "use server";

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const nextPath = String(formData.get("next") ?? "/dashboard");

  if (!email) {
    redirect(`/login?error=${encodeURIComponent("Email requis.")}`);
  }

  const supabase = await createSupabaseServerClient();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const callbackUrl = new URL("/auth/callback", baseUrl);
  callbackUrl.searchParams.set("next", nextPath);

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: callbackUrl.toString(),
      shouldCreateUser: false,
    },
  });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect(
    `/login?message=${encodeURIComponent("Lien magique envoyé. Vérifie ton email.")}`,
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  const nextPath = searchParams.next ?? "/dashboard";

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">
        Connexion LocalQueue
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        Reçois un lien magique pour accéder à ton tableau de bord.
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

      <form action={loginAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={nextPath} />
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
          Envoyer le lien magique
        </button>
      </form>

      <p className="mt-6 text-sm text-zinc-600">
        Nouveau commerce ?{" "}
        <Link className="font-medium text-foreground underline" href="/register">
          Créer un compte
        </Link>
      </p>
    </main>
  );
}
