import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DataRekap } from "@/lib/rekap";

/** Data rekap layanan untuk rentang tanggal (inklusif). null bila tabel belum dibuat. */
export async function ambilRekap(dari: string, sampai: string): Promise<DataRekap | null> {
  const sb = await createClient();
  const [kat, har, ent, top, org] = await Promise.all([
    sb.from("rekap_kategori").select("id, nama, kelompok, urutan, pakai_topik, aktif").order("urutan"),
    sb.from("rekap_harian").select("tanggal, status, catatan, dikunci_oleh, dikunci_pada, diverifikasi_oleh, diverifikasi_pada").gte("tanggal", dari).lte("tanggal", sampai),
    sb.from("rekap_entri").select("tanggal, kategori_id, jumlah, topik_id, dibuat_oleh").gte("tanggal", dari).lte("tanggal", sampai).limit(50000),
    sb.from("info_kategori").select("id, nama").order("urutan"),
    sb.from("profil").select("id, nama"),
  ]);
  if (kat.error || har.error || ent.error) return null;
  return {
    dari,
    sampai,
    kategori: kat.data,
    harian: har.data,
    entri: ent.data,
    topik: top.data ?? [],
    nama: Object.fromEntries((org.data ?? []).map((o) => [o.id, o.nama])),
  };
}
