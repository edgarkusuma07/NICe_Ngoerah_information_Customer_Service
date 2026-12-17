// Pembuat file laporan rekap (Excel & PDF). Dipakai route ekspor.
import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import { applyPlugin, type UserOptions } from "jspdf-autotable";

// applyPlugin dipakai karena ekspor default jspdf-autotable tidak konsisten antara CJS dan ESM.
applyPlugin(jsPDF);
import { barisEkspor, fmtJam, HARI, KATEGORI, KOLOM_EKSPOR, pad, pd, STATUS, statusOf, urut, waktu, type Kegiatan, type rekap } from "@/lib/kegiatan";

const HIJAU = "0E4A2B";
const KUNING = "ECDD3F";

type Rekap = ReturnType<typeof rekap>;

export async function buatExcel(R: Rekap, label: string, dibuat: string, oleh: string) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "NICe";
  const head = (row: ExcelJS.Row, warna: string, putih: boolean) =>
    row.eachCell((c) => {
      c.font = { bold: true, color: { argb: putih ? "FFFFFFFF" : "FF1D2420" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + warna } };
      c.border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };
    });

  const s1 = wb.addWorksheet("Rekap");
  s1.columns = [{ width: 30 }, { width: 14 }, { width: 12 }, { width: 10 }, { width: 8 }, { width: 8 }];
  s1.addRow(["RSUP Prof. Ngoerah"]).font = { bold: true, size: 14 };
  s1.addRow(["Divisi Hukum & Hubungan Masyarakat"]);
  s1.addRow(["LAPORAN REKAP KEGIATAN"]).font = { bold: true, size: 12 };
  s1.addRow(["Periode", label]);
  s1.addRow(["Dibuat", `${dibuat} oleh ${oleh}`]);
  s1.addRow([]);
  head(s1.addRow(["Ringkasan status", "Jumlah"]), HIJAU, true);
  s1.addRow(["Direncanakan", R.jumlah.rencana]);
  s1.addRow(["Terlambat", R.jumlah.terlambat]);
  s1.addRow(["Selesai", R.jumlah.selesai]);
  s1.addRow(["Total", R.L.length]).font = { bold: true };
  s1.addRow(["Tingkat penyelesaian", `${R.tingkat}%`]);
  s1.addRow([]);
  head(s1.addRow(["Kategori", "Direncanakan", "Terlambat", "Selesai", "Total", "Jam"]), HIJAU, true);
  R.perKategori.forEach((r) => s1.addRow([r.n, r.rencana, r.terlambat, r.selesai, r.total, Math.round(r.jam * 10) / 10]));

  const s2 = wb.addWorksheet("Detail kegiatan");
  s2.columns = [5, 12, 9, 16, 42, 14, 24, 24, 13, 20, 36].map((w) => ({ width: w }));
  head(s2.addRow(KOLOM_EKSPOR), KUNING, false);
  barisEkspor(R.L).forEach((r) => {
    const row = s2.addRow(r);
    const st = row.getCell(9);
    st.font = { bold: true, color: { argb: r[8] === "Terlambat" ? "FFB91C1C" : r[8] === "Selesai" ? "FF15803D" : "FF1D4ED8" } };
    row.alignment = { vertical: "top", wrapText: true };
  });
  s2.autoFilter = { from: "A1", to: { row: R.L.length + 1, column: KOLOM_EKSPOR.length } };
  s2.views = [{ state: "frozen", ySplit: 1 }];
  return wb.xlsx.writeBuffer();
}

export function buatPdf(R: Rekap, label: string, dibuat: string, tglTtd: string) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const finalY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const hijau: [number, number, number] = [14, 74, 43];
  const autoTable = (_d: jsPDF, o: UserOptions) => (doc as unknown as { autoTable: (o: UserOptions) => void }).autoTable(o);

  doc.setFont("helvetica", "bold").setFontSize(14).text("RSUP Prof. Ngoerah", W / 2, 14, { align: "center" });
  doc.setFont("helvetica", "normal").setFontSize(10).text("Divisi Hukum & Hubungan Masyarakat", W / 2, 20, { align: "center" });
  doc.setLineWidth(0.8).line(14, 24, W - 14, 24);
  doc.setLineWidth(0.2).line(14, 25.2, W - 14, 25.2);
  doc.setFont("helvetica", "bold").setFontSize(12).text("LAPORAN REKAP KEGIATAN", W / 2, 33, { align: "center" });
  doc.setFont("helvetica", "normal").setFontSize(10).text(`Periode: ${label}`, W / 2, 39, { align: "center" });

  const m = { left: 14, right: 14 };
  autoTable(doc, {
    startY: 45,
    head: [["Direncanakan", "Terlambat", "Selesai", "Total", "Tingkat penyelesaian"]],
    body: [[R.jumlah.rencana, R.jumlah.terlambat, R.jumlah.selesai, R.L.length, `${R.tingkat}%`]],
    theme: "grid",
    headStyles: { fillColor: hijau },
    styles: { halign: "center", fontSize: 10 },
    margin: m,
  });
  autoTable(doc, {
    startY: finalY() + 6,
    head: [["Kategori", "Direncanakan", "Terlambat", "Selesai", "Total", "Jam"]],
    body: R.perKategori.map((r) => [r.n, r.rencana, r.terlambat, r.selesai, r.total, fmtJam(r.jam)]),
    theme: "grid",
    headStyles: { fillColor: hijau },
    styles: { fontSize: 9 },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" } },
    margin: m,
  });
  autoTable(doc, {
    startY: finalY() + 8,
    head: [KOLOM_EKSPOR.slice(0, 10)],
    body: barisEkspor(R.L).map((r) => r.slice(0, 10)),
    theme: "grid",
    headStyles: { fillColor: [236, 221, 63], textColor: 20 },
    styles: { fontSize: 8, cellPadding: 1.8 },
    columnStyles: { 0: { halign: "right", cellWidth: 9 }, 4: { cellWidth: 62 } },
    didParseCell: (d) => {
      if (d.section === "body" && d.column.index === 8) {
        d.cell.styles.textColor = d.cell.raw === "Terlambat" ? [185, 28, 28] : d.cell.raw === "Selesai" ? [21, 128, 61] : [29, 78, 216];
        d.cell.styles.fontStyle = "bold";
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
  [tglTtd, "Mengetahui,", "Ka. Sub Bag Hukum", "", "", "", "(..............................)", "NIP."].forEach((s, i) => doc.text(s, x, y + i * 5.5, { align: "center" }));
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i).setFontSize(8).setTextColor(120);
    doc.text(`Dicetak dari NICe · ${dibuat} · Halaman ${i} dari ${n}`, 14, 200);
  }
  return doc.output("arraybuffer");
}

/* ───────────── Cetak jadwal (harian / mingguan / bulanan) ───────────── */

export type JenisCetak = "harian" | "mingguan" | "bulanan";

/**
 * Excel jadwal bergaya papan kantor: NO, HARI, TANGGAL digabung per hari.
 * Mingguan menampilkan ketujuh hari (hari kosong ditandai "—"); bulanan hanya hari yang ada kegiatannya.
 */
export async function buatExcelJadwal(o: {
  jenis: JenisCetak;
  judul: string;
  label: string;
  dibuat: string;
  oleh: string;
  hari: string[];
  list: Kegiatan[];
  stamp: string;
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "NICe";
  const ws = wb.addWorksheet("Jadwal", {
    pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } },
  });
  const harian = o.jenis === "harian";
  const kolom = harian
    ? ["No", "Waktu", "Kegiatan", "Kategori", "Tempat", "Keterangan", "Status", "Catatan"]
    : ["No", "Hari", "Tanggal", "Waktu", "Kegiatan", "Kategori", "Tempat", "Keterangan", "Status", "Catatan"];
  ws.columns = (harian ? [5, 15, 42, 14, 24, 24, 14, 34] : [5, 10, 12, 15, 40, 14, 22, 22, 14, 30]).map((w) => ({ width: w }));
  const n = kolom.length;
  const garis = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } as const;

  const judulBaris = (teks: string, font: Partial<ExcelJS.Font>) => {
    const r = ws.addRow([teks]);
    ws.mergeCells(r.number, 1, r.number, n);
    r.getCell(1).font = font;
    r.getCell(1).alignment = { horizontal: "center" };
  };
  judulBaris("RSUP Prof. Ngoerah", { bold: true, size: 14 });
  judulBaris("Divisi Hukum & Hubungan Masyarakat", { size: 11 });
  judulBaris(o.judul.toUpperCase(), { bold: true, size: 13, color: { argb: "FF" + HIJAU } });
  judulBaris(o.label, { bold: true, size: 11 });

  const urutList = [...o.list].sort(urut);
  const st = urutList.map((a) => statusOf(a, o.stamp));
  const hitung = (k: string) => st.filter((s) => s === k).length;
  const ring = ws.addRow([`Total ${urutList.length} kegiatan · Direncanakan ${hitung("rencana")} · Terlambat ${hitung("terlambat")} · Selesai ${hitung("selesai")}`]);
  ws.mergeCells(ring.number, 1, ring.number, n);
  ring.getCell(1).alignment = { horizontal: "center" };
  ring.getCell(1).font = { italic: true, color: { argb: "FF4B5563" } };
  ws.addRow([]);

  const hd = ws.addRow(kolom.map((k) => k.toUpperCase()));
  hd.height = 22;
  hd.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF1D2420" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + KUNING } };
    c.alignment = { horizontal: "center", vertical: "middle" };
    c.border = garis;
  });
  const barisHeader = hd.number;

  const warnaStatus = { rencana: "FF1D4ED8", terlambat: "FFB91C1C", selesai: "FF15803D" } as const;
  const isi = (a: Kegiatan) => {
    const s = statusOf(a, o.stamp);
    return { v: [waktu(a), a.judul, KATEGORI[a.kategori].n, a.tempat, a.keterangan, STATUS[s].n, a.catatan], s };
  };
  const tulis = (vals: (string | number)[], s?: keyof typeof warnaStatus) => {
    const r = ws.addRow(vals);
    r.eachCell({ includeEmpty: true }, (c, i) => {
      if (i > n) return;
      c.border = garis;
      c.alignment = { vertical: "top", wrapText: true, horizontal: i === 1 ? "center" : undefined };
    });
    if (s) r.getCell(n - 1).font = { bold: true, color: { argb: warnaStatus[s] } };
    return r;
  };

  if (harian) {
    if (!urutList.length) tulis(["—", "", "Tidak ada kegiatan", "", "", "", "", ""]);
    urutList.forEach((a, i) => {
      const x = isi(a);
      tulis([i + 1, ...x.v], x.s);
    });
  } else {
    let no = 0;
    for (const ds of o.hari) {
      const L = urutList.filter((a) => a.tanggal === ds);
      if (!L.length && o.jenis === "bulanan") continue;
      no++;
      const d = pd(ds);
      const tgl = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
      const awalBaris = ws.rowCount + 1;
      if (!L.length) tulis([no, HARI[d.getDay()], tgl, "—", "", "", "", "", "", ""]);
      L.forEach((a) => {
        const x = isi(a);
        tulis([no, HARI[d.getDay()], tgl, ...x.v], x.s);
      });
      const akhirBaris = ws.rowCount;
      for (let c = 1; c <= 3; c++) {
        if (akhirBaris > awalBaris) ws.mergeCells(awalBaris, c, akhirBaris, c);
        const cell = ws.getCell(awalBaris, c);
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.font = { bold: c === 2 };
      }
    }
    if (no === 0) tulis(["—", "", "", "", "Tidak ada kegiatan", "", "", "", "", ""]);
  }

  ws.views = [{ state: "frozen", ySplit: barisHeader }];
  ws.pageSetup.printTitlesRow = `${barisHeader}:${barisHeader}`;
  ws.addRow([]);
  const kaki = ws.addRow([`Dibuat ${o.dibuat} oleh ${o.oleh} · NICe`]);
  ws.mergeCells(kaki.number, 1, kaki.number, n);
  kaki.getCell(1).font = { size: 9, color: { argb: "FF6B7280" } };
  return wb.xlsx.writeBuffer();
}
