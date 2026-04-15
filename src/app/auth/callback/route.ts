import { NextResponse, type NextRequest } from "next/server";

import { slugify, withSlugSuffix } from "@/lib/slug";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function resolveAvailableSlug(
  baseSlug: string,
  hasSlug: (slug: string) => Promise<boolean>,
) {
  for (let i = 0; i < 100; i += 1) {
    const candidate = withSlugSuffix(baseSlug, i);
    const exists = await hasSlug(candidate);
    if (!exists) {
      return candidate;
    }
  }

  return `${baseSlug.slice(0, 40)}-${Date.now().toString().slice(-8)}`;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = requestUrl.searchParams.get("next") ?? "/dashboard";
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!code) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent("Code de connexion manquant.")}`, baseUrl),
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(exchangeError.message)}`, baseUrl),
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent("Session utilisateur introuvable.")}`, baseUrl),
    );
  }

  const { count } = await supabase
    .from("shops")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id);

  if (!count) {
    const rawShopName =
      typeof user.user_metadata.shop_name === "string"
        ? user.user_metadata.shop_name.trim()
        : "";
    const shopName = rawShopName || "Mon commerce";
    const baseSlug = slugify(
      typeof user.user_metadata.shop_slug_base === "string"
        ? user.user_metadata.shop_slug_base
        : shopName,
    );
    const fallbackBase = baseSlug || `shop-${user.id.slice(0, 8)}`;

    const availableSlug = await resolveAvailableSlug(fallbackBase, async (candidate) => {
      const { data } = await supabase
        .from("shops")
        .select("id")
        .eq("slug", candidate)
        .maybeSingle();
      return Boolean(data);
    });

    const { error: insertError } = await supabase.from("shops").insert({
      owner_id: user.id,
      name: shopName,
      slug: availableSlug,
      plan: "starter",
    });

    if (insertError) {
      return NextResponse.redirect(
        new URL(
          `/login?error=${encodeURIComponent("Compte créé mais shop non initialisé.")}`,
          baseUrl,
        ),
      );
    }
  }

  return NextResponse.redirect(new URL(nextPath, baseUrl));
}
