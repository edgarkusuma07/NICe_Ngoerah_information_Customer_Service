import type { Metadata } from "next";
import { Monitoring } from "./monitoring";
import { ambilKegiatan } from "@/lib/data";
import { bacaFilter, periode } from "@/lib/kegiatan";

export const metadata: Metadata = { title: "Monitoring" };

export default async function Page({ searchParams }: PageProps<"/monitoring">) {
  const f = bacaFilter(await searchParams);
  const P = periode(f);
  const L = await ambilKegiatan(P.dari, P.sampai);
  return <Monitoring list={L} filter={f} p={{ a: P.dari, b: P.sampai, label: P.label }} />;
}
