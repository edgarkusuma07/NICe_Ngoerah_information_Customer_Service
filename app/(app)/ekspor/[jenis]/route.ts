// Unduh Excel jadwal: /ekspor/harian?tgl=  ·  /ekspor/mingguan?minggu=&kategori=  ·  /ekspor/bulanan?bulan=YYYY-MM
import { getCurrentUser } from "@/lib/auth";
import { ambilKegiatan, ambilPengaturan } from "@/lib/data";
import { addD, BULAN, fmtPanjang, hariIni, isYmd, KATEGORI_KEYS, pd, sekarangWita, senin, ymd, type KategoriKey } from "@/lib/kegiatan";
import { buatExcelJadwal } from "@/lib/laporan";

export async function GET(request: Request, ctx: RouteContext<"/ekspor/[jenis]">) {
  const user = await getCurrentUser();
  if (!user || user.peran === "operator") return new Response("Tidak diizinkan", { status: 401 });
  const { jenis } = await ctx.params;
  const sp = new URL(request.url).searchParams;
  const T = hariIni();
  const tgl = (k: string) => (isYmd(sp.get(k)) ? pd(sp.get(k)!) : T);

  let dari: Date, sampai: Date, judul: string, label: string, nama: string;
  if (jenis === "harian") {
    dari = sampai = tgl("tgl");
    judul = "Jadwal Kegiatan Harian";
    label = fmtPanjang(dari);
    nama = `Jadwal-Harian_${ymd(dari)}`;
  } else if (jenis === "mingguan") {
    dari = senin(tgl("minggu"));
    sampai = addD(dari, 6);
    judul = await ambilPengaturan("judul_papan", "Jadwal Kegiatan Ka. Sub Bag Hukum");
    label = `${fmtPanjang(dari)} – ${fmtPanjang(sampai)}`;
    nama = `Jadwal-Mingguan_${ymd(dari)}_sd_${ymd(sampai)}`;
  } else if (jenis === "bulanan") {
    const b = sp.get("bulan") ?? "";
    const awal = /^\d{4}-\d{2}$/.test(b) ? pd(`${b}-01`) : new Date(T.getFullYear(), T.getMonth(), 1);
    dari = awal;
    sampai = new Date(awal.getFullYear(), awal.getMonth() + 1, 0);
    judul = "Jadwal Kegiatan Bulanan";
    label = `${BULAN[awal.getMonth()]} ${awal.getFullYear()}`;
    nama = `Jadwal-Bulanan_${ymd(awal).slice(0, 7)}`;
  } else return new Response("Jenis tidak dikenal", { status: 404 });

  const kat = sp.get("kategori") ?? "";
  let list = await ambilKegiatan(ymd(dari), ymd(sampai));
  if (jenis === "mingguan" && KATEGORI_KEYS.includes(kat as KategoriKey)) list = list.filter((a) => a.kategori === kat);

  const hari: string[] = [];
  for (let d = dari; d <= sampai; d = addD(d, 1)) hari.push(ymd(d));

  const buf = await buatExcelJadwal({ jenis, judul, label, dibuat: fmtPanjang(T), oleh: user.nama, hari, list, stamp: sekarangWita().stamp });
  return new Response(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nama}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
