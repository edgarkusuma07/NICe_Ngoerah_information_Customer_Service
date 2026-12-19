import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  nama: string;
  email: string;
  peran: "admin" | "staf" | "operator";
  bidang: "hukum" | "humas" | null;
};

/** Pengguna yang sedang login dan masih aktif (null bila tidak). Di-cache per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims?.sub;
  if (!uid) return null;
  const { data: p } = await supabase.from("profil").select("id, nama, email, peran, bidang, aktif").eq("id", uid).maybeSingle();
  if (!p || !p.aktif) return null;
  return { id: p.id, nama: p.nama, email: p.email, peran: p.peran, bidang: p.bidang };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Humas (staf bidang humas) dan admin boleh mengelola isi Bank Informasi. */
export const bisaKelolaInfo = (u: Pick<CurrentUser, "peran" | "bidang">) => u.peran === "admin" || (u.peran === "staf" && u.bidang === "humas");

/** Pengisi rekap harian layanan: operator, admin, dan staf Humas. */
export const bisaIsiRekap = (u: Pick<CurrentUser, "peran" | "bidang">) => u.peran === "operator" || bisaKelolaInfo(u);

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.peran !== "admin") redirect("/");
  return user;
}
