import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookieValues) {
        for (const { name, value, options } of cookieValues) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("plan, stripe_subscription_id")
    .eq("owner_id", user.id)
    .maybeSingle();

  const isUpgradePath = request.nextUrl.pathname.startsWith("/dashboard/upgrade");
  const isPaidPlan = shop?.plan === "pro" || shop?.plan === "chain";
  const isExpired = isPaidPlan && !shop?.stripe_subscription_id;

  if (isExpired && !isUpgradePath) {
    return NextResponse.redirect(new URL("/dashboard/upgrade", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
