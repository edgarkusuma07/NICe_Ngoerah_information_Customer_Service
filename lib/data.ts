import "server-only";
import { createClient } from "@/lib/supabase/server";
import { dariRow, type Kegiatan } from "@/lib/kegiatan";

/** Kegiatan dalam rentang tanggal (inklusif), berurutan, dengan nama pencatat. */
export async function ambilKegiatan(dari: string, sampai: string): Promise<Kegiatan[]> {
  const supabase = await createClient();
  const [{ data, error }, { data: orang }] = await Promise.all([
    supabase.from("kegiatan").select("*").gte("tanggal", dari).lte("tanggal", sampai).order("tanggal").order("jam_mulai").limit(5000),
    supabase.from("profil").select("id, nama"),
  ]);
  if (error) throw new Error("Gagal memuat kegiatan: " + error.message);
  const nama = new Map((orang ?? []).map((o) => [o.id, o.nama]));
  return (data ?? []).map((r) => dariRow(r, nama));
}

export async function ambilPengaturan(kunci: string, bawaan: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("pengaturan").select("nilai").eq("kunci", kunci).maybeSingle();
  return data?.nilai ?? bawaan;
}
