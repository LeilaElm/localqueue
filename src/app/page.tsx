import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <h1 className="text-4xl font-semibold text-foreground">LocalQueue</h1>
      <p className="mt-3 max-w-xl text-zinc-600">
        Gestion de file d'attente virtuelle par QR code pour commerces physiques.
      </p>
      <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row">
        <Link
          href="/register"
          className="inline-flex flex-1 items-center justify-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Créer un compte
        </Link>
        <Link
          href="/login"
          className="inline-flex flex-1 items-center justify-center rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-foreground hover:bg-zinc-100"
        >
          Se connecter
        </Link>
      </div>
    </main>
  );
}
