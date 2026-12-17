import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DaftarPengguna } from "./pengguna";

export const metadata: Metadata = { title: "Pengguna" };

export default async function Page() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profil").select("id, nama, email, peran, bidang, aktif").order("nama");
  return <DaftarPengguna list={data ?? []} meId={me.id} />;
}
