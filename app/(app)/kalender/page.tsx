import type { Metadata } from "next";
import { Kalender } from "./kalender";
import { ambilKegiatan } from "@/lib/data";
import { addD, hariIni, isYmd, pd, senin, ymd } from "@/lib/kegiatan";

export const metadata: Metadata = { title: "Kalender" };

export default async function Page({ searchParams }: PageProps<"/kalender">) {
  const sp = await searchParams;
  const T = hariIni();
  const b = typeof sp.bulan === "string" && /^\d{4}-\d{2}$/.test(sp.bulan) ? pd(sp.bulan + "-01") : new Date(T.getFullYear(), T.getMonth(), 1);
  const awal = senin(b);
  const L = await ambilKegiatan(ymd(awal), ymd(addD(awal, 41)));
  const tgl = typeof sp.tgl === "string" && isYmd(sp.tgl) ? sp.tgl : ymd(T).slice(0, 7) === ymd(b).slice(0, 7) ? ymd(T) : ymd(b);
  return <Kalender key={ymd(b)} bulan={ymd(b)} list={L} tglAwal={tgl} />;
}
