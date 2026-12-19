import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_SIAP, SUPABASE_URL } from "./env";

const PUBLIC_PATHS = ["/login"];
const OPERATOR_PATHS = ["/rekap", "/informasi"];

export async function updateSession(request: NextRequest) {
  if (!SUPABASE_SIAP) {
    // Konfigurasi belum diisi: arahkan ke halaman login yang menampilkan petunjuk.
    const p = request.nextUrl.pathname;
    return p === "/login" ? NextResponse.next() : redirectWithCookies(request, NextResponse.next(), "/login");
  }
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (!userId && !isPublic) return redirectWithCookies(request, response, "/login");
  if (userId) {
    // Akun tanpa profil NICe yang aktif (mis. dinonaktifkan admin) langsung dikeluarkan.
    const { data: p } = await supabase.from("profil").select("aktif, peran").eq("id", userId).maybeSingle();
    if (!p?.aktif) {
      await supabase.auth.signOut({ scope: "local" });
      return isPublic ? response : redirectWithCookies(request, response, "/login");
    }
    const beranda = p.peran === "operator" ? "/rekap" : "/";
    if (isPublic) return redirectWithCookies(request, response, beranda);
    // Operator hanya membuka Dashboard Rekap dan Bank Informasi.
    if (p.peran === "operator" && !OPERATOR_PATHS.some((o) => path === o || path.startsWith(`${o}/`))) {
      return redirectWithCookies(request, response, beranda);
    }
  }
  return response;
}

function redirectWithCookies(request: NextRequest, from: NextResponse, to: string) {
  const url = request.nextUrl.clone();
  url.pathname = to;
  url.search = "";
  const res = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  return res;
}
