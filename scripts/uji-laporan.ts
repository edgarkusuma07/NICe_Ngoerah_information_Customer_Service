// Uji cepat pembuat laporan tanpa database. Pemakaian: npx tsx scripts/uji-laporan.ts <folder-output>
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { bacaFilter, rekap, type Kegiatan } from "../lib/kegiatan";
import { buatExcel, buatPdf } from "../lib/laporan";

const k = (i: number, tanggal: string, selesai: boolean): Kegiatan => ({
  id: String(i), judul: `Kegiatan contoh ${i}`, tempat: "Aula Yudistira", tanggal, mulai: "09:00", akhir: "11:00",
  sampaiSelesai: i % 3 === 0, kategori: (["rapat", "hukum", "acara"] as const)[i % 3], keterangan: "MC: Humas", catatan: "", selesai, dibuatOleh: "Admin",
});
const list = Array.from({ length: 60 }, (_, i) => k(i, `2026-12-${String((i % 28) + 1).padStart(2, "0")}`, i % 4 === 0));
const R = rekap(list, bacaFilter({}), "2026-12-16 10:00");
const out = process.argv[2] ?? ".";
writeFileSync(join(out, "uji.xlsx"), Buffer.from(await buatExcel(R, "Desember 2026", "Rabu, 16 Desember 2026", "Admin")));
writeFileSync(join(out, "uji.pdf"), Buffer.from(buatPdf(R, "Desember 2026", "Rabu, 16 Desember 2026", "Denpasar, 16 Desember 2026")));
console.log("ok", R.jumlah, R.tingkat + "%");
