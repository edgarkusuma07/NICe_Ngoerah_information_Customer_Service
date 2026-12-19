// Laporan rekap harian layanan (Excel & PDF) — bukti layanan Bank Informasi / Humas.
import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import { applyPlugin, type UserOptions } from "jspdf-autotable";
import { HARI, pd } from "@/lib/kegiatan";
import { kategoriTampil, ringkas, STATUS_REKAP, topikTerbanyak, totalPerKategori, type DataRekap } from "@/lib/rekap";

applyPlugin(jsPDF);

const HIJAU = "0E4A2B";
const KUNING = "ECDD3F";

function susun(D: DataRekap) {
  const K = kategoriTampil(D);
  const R = [...ringkas(D).values()];
  const per = totalPerKategori(D);
  const total = R.reduce((a, r) => a + r.total, 0);
  const baris = R.map((r) => {
    const T = pd(r.tanggal);
    return {
      tgl: `${String(T.getDate()).padStart(2, "0")}/${String(T.getMonth() + 1).padStart(2, "0")}/${T.getFullYear()}`,
      hari: HARI[T.getDay()],
      angka: K.map((k) => r.angka[k.id] ?? 0),
      total: r.total,
      status: STATUS_REKAP[r.status ?? "draft"].n,
      penginput: r.penginput.join(", "),
    };
  });
  return { K, baris, per, total, topik: topikTerbanyak(D), hariTerisi: R.filter((r) => r.total > 0).length };
}

export async function buatExcelRekap(D: DataRekap, label: string, dibuat: string, oleh: string) {
  const S = susun(D);
  const wb = new ExcelJS.Workbook();
  wb.creator = "NICe";
  const garis = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } as const;
  const head = (row: ExcelJS.Row, warna: string, putih: boolean) =>
    row.eachCell((c) => {
      c.font = { bold: true, color: { argb: putih ? "FFFFFFFF" : "FF1D2420" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + warna } };
      c.border = garis;
      c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    });

  // ── Ringkasan
  const s1 = wb.addWorksheet("Ringkasan");
  s1.columns = [{ width: 34 }, { width: 22 }, { width: 12 }];
  s1.addRow(["RSUP Prof. Ngoerah"]).font = { bold: true, size: 14 };
  s1.addRow(["Divisi Hukum & Hubungan Masyarakat"]);
  s1.addRow(["REKAP HARIAN LAYANAN INFORMASI & HUMAS"]).font = { bold: true, size: 12 };
  s1.addRow(["Periode", label]);
  s1.addRow(["Dibuat", `${dibuat} oleh ${oleh}`]);
  s1.addRow(["Catatan", "Hanya angka agregat, tanpa data pasien."]);
  s1.addRow([]);
  head(s1.addRow(["Kategori", "Kelompok", "Jumlah"]), HIJAU, true);
  S.K.forEach((k) => s1.addRow([k.nama, k.kelompok, S.per[k.id] ?? 0]).eachCell((c) => (c.border = garis)));
  const tot = s1.addRow(["Total seluruh aktivitas", "", S.total]);
  tot.font = { bold: true };
  tot.eachCell((c) => (c.border = garis));
  s1.addRow(["Hari dengan aktivitas", "", S.hariTerisi]);

  // ── Rekap harian
  const s2 = wb.addWorksheet("Rekap harian");
  const kolom = ["Tanggal", "Hari", ...S.K.map((k) => k.nama), "Total", "Status", "Penginput"];
  s2.columns = kolom.map((_, i) => ({ width: i === 0 ? 12 : i === 1 ? 9 : i === kolom.length - 1 ? 34 : i === kolom.length - 2 ? 13 : 12 }));
  const h = s2.addRow(kolom);
  head(h, KUNING, false);
  h.height = 42;
  S.baris.forEach((b) => {
    const r = s2.addRow([b.tgl, b.hari, ...b.angka, b.total, b.status, b.penginput]);
    r.eachCell((c) => (c.border = garis));
    r.getCell(kolom.length - 2).font = { bold: true, color: { argb: b.status === "Terverifikasi" ? "FF15803D" : b.status === "Dikunci" ? "FF1D4ED8" : "FF6B736D" } };
    r.getCell(S.K.length + 3).font = { bold: true };
  });
  const jml = s2.addRow(["Jumlah", "", ...S.K.map((k) => S.per[k.id] ?? 0), S.total, "", ""]);
  jml.font = { bold: true };
  jml.eachCell((c) => {
    c.border = garis;
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCF5E5" } };
  });
  s2.views = [{ state: "frozen", ySplit: 1, xSplit: 2 }];
  s2.pageSetup = { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "1:1" };

  // ── Topik
  const s3 = wb.addWorksheet("Topik terbanyak");
  s3.columns = [{ width: 6 }, { width: 40 }, { width: 12 }];
  head(s3.addRow(["No", "Topik yang ditanyakan", "Jumlah"]), HIJAU, true);
  if (S.topik.length) S.topik.forEach((t, i) => s3.addRow([i + 1, t.nama, t.v]).eachCell((c) => (c.border = garis)));
  else s3.addRow(["", "Belum ada topik tercatat", ""]);

  return wb.xlsx.writeBuffer();
}

export function buatPdfRekap(D: DataRekap, label: string, dibuat: string, tglTtd: string) {
  const S = susun(D);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const finalY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const autoTable = (o: UserOptions) => (doc as unknown as { autoTable: (o: UserOptions) => void }).autoTable(o);
  const hijau: [number, number, number] = [14, 74, 43];
  const m = { left: 14, right: 14 };

  doc.setFont("helvetica", "bold").setFontSize(14).text("RSUP Prof. Ngoerah", W / 2, 14, { align: "center" });
  doc.setFont("helvetica", "normal").setFontSize(10).text("Divisi Hukum & Hubungan Masyarakat", W / 2, 20, { align: "center" });
  doc.setLineWidth(0.8).line(14, 24, W - 14, 24);
  doc.setLineWidth(0.2).line(14, 25.2, W - 14, 25.2);
  doc.setFont("helvetica", "bold").setFontSize(12).text("REKAP HARIAN LAYANAN INFORMASI & HUMAS", W / 2, 33, { align: "center" });
  doc.setFont("helvetica", "normal").setFontSize(10).text(`Periode: ${label} · Total ${S.total} aktivitas`, W / 2, 39, { align: "center" });

  autoTable({
    startY: 45,
    head: [["Kategori", "Kelompok", "Jumlah"]],
    body: [...S.K.map((k) => [k.nama, k.kelompok, S.per[k.id] ?? 0]), [{ content: "Total", colSpan: 2, styles: { fontStyle: "bold" } }, { content: S.total, styles: { fontStyle: "bold" } }]],
    theme: "grid",
    headStyles: { fillColor: hijau },
    styles: { fontSize: 9 },
    columnStyles: { 2: { halign: "right", cellWidth: 22 } },
    tableWidth: 150,
    margin: m,
  });
  const yKat = finalY();
  if (S.topik.length) {
    autoTable({
      startY: 45,
      head: [["Topik terbanyak", "Jumlah"]],
      body: S.topik.slice(0, 10).map((t) => [t.nama, t.v]),
      theme: "grid",
      headStyles: { fillColor: hijau },
      styles: { fontSize: 9 },
      columnStyles: { 1: { halign: "right", cellWidth: 20 } },
      margin: { left: 172, right: 14 },
    });
  }

  autoTable({
    startY: Math.max(yKat, S.topik.length ? finalY() : 0) + 8,
    head: [["Tanggal", "Hari", ...S.K.map((k) => k.nama), "Total", "Status"]],
    body: [
      ...S.baris.map((b) => [b.tgl, b.hari, ...b.angka, b.total, b.status]),
      ["Jumlah", "", ...S.K.map((k) => S.per[k.id] ?? 0), S.total, ""],
    ],
    theme: "grid",
    headStyles: { fillColor: [236, 221, 63], textColor: 20, fontSize: 7, halign: "center", valign: "middle" },
    styles: { fontSize: 7.5, cellPadding: 1.4, halign: "center" },
    columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 14 } },
    didParseCell: (d) => {
      if (d.section === "body" && d.row.index === S.baris.length) d.cell.styles.fontStyle = "bold";
      if (d.section === "body" && d.column.index === S.K.length + 3) {
        d.cell.styles.textColor = d.cell.raw === "Terverifikasi" ? [21, 128, 61] : d.cell.raw === "Dikunci" ? [29, 78, 216] : [107, 115, 109];
      }
    },
    margin: m,
  });

  let y = finalY() + 12;
  if (y > 165) {
    doc.addPage();
    y = 20;
  }
  const x = W - 47;
  doc.setFontSize(10);
  [tglTtd, "Mengetahui,", "", "", "", "", "(..............................)", "NIP."].forEach((s, i) => doc.text(s, x, y + i * 5.5, { align: "center" }));
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i).setFontSize(8).setTextColor(120);
    doc.text(`Dicetak dari NICe · ${dibuat} · Hanya angka agregat, tanpa data pasien · Halaman ${i} dari ${n}`, 14, 200);
  }
  return doc.output("arraybuffer");
}
