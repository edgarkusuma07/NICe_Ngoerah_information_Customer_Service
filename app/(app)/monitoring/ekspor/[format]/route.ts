import { getCurrentUser } from "@/lib/auth";
import { ambilKegiatan } from "@/lib/data";
import { BULAN, bacaFilter, fmtPanjang, hariIni, periode, rekap, sekarangWita } from "@/lib/kegiatan";
import { buatExcel, buatPdf } from "@/lib/laporan";

export async function GET(request: Request, ctx: RouteContext<"/monitoring/ekspor/[format]">) {
  const user = await getCurrentUser();
  if (!user || user.peran === "operator") return new Response("Tidak diizinkan", { status: 401 });
  const { format } = await ctx.params;
  if (format !== "excel" && format !== "pdf") return new Response("Format tidak dikenal", { status: 404 });

  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const f = bacaFilter(sp);
  const P = periode(f);
  const now = sekarangWita();
  const R = rekap(await ambilKegiatan(P.dari, P.sampai), f, now.stamp);
  const nama = `Rekap-Kegiatan-Hukum-Humas_${P.dari}_sd_${P.sampai}`;
  const T = hariIni();
  const tglTtd = `Denpasar, ${T.getDate()} ${BULAN[T.getMonth()]} ${T.getFullYear()}`;

  if (format === "excel") {
    const buf = await buatExcel(R, P.label, fmtPanjang(T), user.nama);
    return new Response(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${nama}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }
  const pdf = buatPdf(R, P.label, fmtPanjang(T), tglTtd);
  return new Response(pdf, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${nama}.pdf"`, "Cache-Control": "no-store" },
  });
}

