import type { Metadata } from "next";
import { Jadwal } from "./jadwal";
import { ambilKegiatan } from "@/lib/data";
import { addD, hariIni, isYmd, pd, senin, ymd } from "@/lib/kegiatan";

export const metadata: Metadata = { title: "Jadwal harian" };

export default async function Page({ searchParams }: PageProps<"/jadwal">) {
  const sp = await searchParams;
  const tgl = typeof sp.tgl === "string" && isYmd(sp.tgl) ? sp.tgl : ymd(hariIni());
  const mon = senin(pd(tgl));
  const L = await ambilKegiatan(ymd(mon), ymd(addD(mon, 6)));
  return <Jadwal tgl={tgl} list={L} />;
}
