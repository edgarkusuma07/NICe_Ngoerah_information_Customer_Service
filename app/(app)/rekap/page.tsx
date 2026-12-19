import type { Metadata } from "next";
import { bisaIsiRekap, bisaKelolaInfo, requireUser } from "@/lib/auth";
import { addD, isYmd, pd, sekarangWita, ymd } from "@/lib/kegiatan";
import { periodeRekap, type PeriodeRekap } from "@/lib/rekap";
import { ambilRekap } from "@/lib/rekap-data";
import { RekapLayanan } from "./rekap-layanan";

export const metadata: Metadata = { title: "Rekap layanan" };

export default async function Page({ searchParams }: PageProps<"/rekap">) {
  const user = await requireUser();
  const sp = await searchParams;
  const hari = sekarangWita().tanggal;
  const tglIn = typeof sp.tgl === "string" && isYmd(sp.tgl) ? sp.tgl : hari;
  const tgl = tglIn > hari ? hari : tglIn;
  const periode: PeriodeRekap = sp.periode === "30" || sp.periode === "bulan" ? sp.periode : "7";
  const P = periodeRekap(tgl, periode);
  // Ambil juga sehari sebelum tanggal terpilih untuk perbandingan.
  const kemarin = ymd(addD(pd(tgl), -1));
  const dari = kemarin < P.dari ? kemarin : P.dari;
  const D = await ambilRekap(dari, tgl);

  return (
    <RekapLayanan
      data={D}
      tgl={tgl}
      hari={hari}
      periode={periode}
      rentang={P}
      bisaIsi={bisaIsiRekap(user)}
      kelola={bisaKelolaInfo(user)}
    />
  );
}
