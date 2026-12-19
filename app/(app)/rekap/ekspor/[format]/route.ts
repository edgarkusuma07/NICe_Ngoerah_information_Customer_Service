import { getCurrentUser } from "@/lib/auth";
import { BULAN, fmtD, fmtPanjang, hariIni, isYmd, pd } from "@/lib/kegiatan";
import { buatExcelRekap, buatPdfRekap } from "@/lib/laporan-rekap";
import { ambilRekap } from "@/lib/rekap-data";

export async function GET(request: Request, ctx: RouteContext<"/rekap/ekspor/[format]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Tidak diizinkan", { status: 401 });
  const { format } = await ctx.params;
  if (format !== "xlsx" && format !== "pdf") return new Response("Format tidak dikenal", { status: 404 });

  const sp = new URL(request.url).searchParams;
  const dari = sp.get("dari") ?? "", sampai = sp.get("sampai") ?? "";
  if (!isYmd(dari) || !isYmd(sampai) || dari > sampai) return new Response("Tanggal tidak valid", { status: 400 });
  if ((pd(sampai).getTime() - pd(dari).getTime()) / 864e5 > 366) return new Response("Rentang maksimal 1 tahun", { status: 400 });

  const D = await ambilRekap(dari, sampai);
  if (!D) return new Response("Tabel rekap belum dibuat", { status: 503 });
  const label = dari === sampai ? fmtD(dari) : `${fmtD(dari)} – ${fmtD(sampai)}`;
  const T = hariIni();
  const nama = `Rekap-Layanan-Humas_${dari}_sd_${sampai}`;

  if (format === "xlsx") {
    const buf = await buatExcelRekap(D, label, fmtPanjang(T), user.nama);
    return new Response(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${nama}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }
  const pdf = buatPdfRekap(D, label, fmtPanjang(T), `Denpasar, ${T.getDate()} ${BULAN[T.getMonth()]} ${T.getFullYear()}`);
  return new Response(pdf, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${nama}.pdf"`, "Cache-Control": "no-store" },
  });
}
