import type { Metadata } from "next";
import { Papan } from "./papan";
import { ambilKegiatan, ambilPengaturan } from "@/lib/data";
import { addD, hariIni, isYmd, pd, senin, ymd } from "@/lib/kegiatan";

export const metadata: Metadata = { title: "Papan kegiatan" };

export default async function Page({ searchParams }: PageProps<"/papan">) {
  const sp = await searchParams;
  const mon = senin(typeof sp.minggu === "string" && isYmd(sp.minggu) ? pd(sp.minggu) : hariIni());
  const [L, judul] = await Promise.all([ambilKegiatan(ymd(mon), ymd(addD(mon, 6))), ambilPengaturan("judul_papan", "Jadwal Kegiatan Ka. Sub Bag Hukum")]);
  return <Papan senin={ymd(mon)} list={L} judul={judul} />;
}
