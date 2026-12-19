import type { Metadata } from "next";
import { Monitoring } from "./monitoring";
import { ambilKegiatan } from "@/lib/data";
import { bacaFilter, periode } from "@/lib/kegiatan";
import { kategoriTampil, ringkas, topikTerbanyak, totalPerKategori } from "@/lib/rekap";
import { ambilRekap } from "@/lib/rekap-data";

export const metadata: Metadata = { title: "Monitoring" };

export default async function Page({ searchParams }: PageProps<"/monitoring">) {
  const f = bacaFilter(await searchParams);
  const P = periode(f);
  const [L, D] = await Promise.all([ambilKegiatan(P.dari, P.sampai), ambilRekap(P.dari, P.sampai)]);
  // Ringkasan rekap layanan informasi (bukti layanan) untuk periode yang sama.
  let layanan = null;
  if (D) {
    const per = totalPerKategori(D);
    const hari = [...ringkas(D).values()];
    layanan = {
      total: hari.reduce((a, r) => a + r.total, 0),
      hariTerisi: hari.filter((r) => r.total > 0).length,
      terverifikasi: hari.filter((r) => r.status === "terverifikasi").length,
      belum: hari.filter((r) => r.total > 0 && r.status !== "terverifikasi").length,
      kategori: kategoriTampil(D).map((k) => ({ n: k.nama, v: per[k.id] ?? 0 })),
      topik: topikTerbanyak(D).slice(0, 5),
    };
  }
  return <Monitoring list={L} filter={f} p={{ a: P.dari, b: P.sampai, label: P.label }} layanan={layanan} />;
}
