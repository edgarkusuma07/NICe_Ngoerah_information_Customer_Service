// Mengisi contoh kegiatan (3 bulan terakhir + agenda dari papan kantor). Pemakaian: npm run seed:demo
import { adminClient } from "./client";
import { addD, hariIni, pad, ymd, type KategoriKey } from "../lib/kegiatan";

type R = { tanggal: string; jam_mulai: string; jam_selesai: string; sampai_selesai?: boolean; judul: string; tempat: string; kategori: KategoriKey; keterangan?: string; catatan?: string; selesai?: boolean };

const pool: [string, string, KategoriKey, string, string][] = [
  ["Rapat koordinasi mingguan Hukum & Humas", "Ruang rapat divisi", "rapat", "08:00", "09:30"],
  ["Rapat bersama Direksi", "Ruang rapat Direksi", "rapat", "13:00", "15:00"],
  ["Telaah draf peraturan direktur", "Kantor Bagian Hukum", "hukum", "09:00", "12:00"],
  ["Pendampingan mediasi keluhan medis", "Ruang mediasi", "hukum", "10:00", "12:00"],
  ["Konsultasi hukum unit pelayanan", "Kantor Bagian Hukum", "hukum", "13:00", "14:30"],
  ["Review perjanjian kerja sama mitra", "Kantor Bagian Hukum", "kontrak", "09:00", "11:00"],
  ["Penyusunan siaran pers", "Ruang Humas", "publikasi", "09:00", "11:00"],
  ["Monitoring pemberitaan media", "Ruang Humas", "publikasi", "08:00", "09:00"],
  ["Tindak lanjut pengaduan pasien", "Loket informasi", "pengaduan", "10:00", "11:30"],
  ["Layanan permohonan informasi publik", "Loket informasi", "pengaduan", "08:00", "12:00"],
  ["Penyambutan kunjungan tamu", "Lobi utama", "acara", "09:00", "11:00"],
  ["Penyusunan laporan bulanan divisi", "Ruang divisi", "lainnya", "13:00", "15:00"],
];

const T = hariIni();
let s = 7;
const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
const rows: R[] = [];
for (let d = -90; d <= -1; d++) {
  const day = addD(T, d);
  if (day.getDay() === 0 || day.getDay() === 6) continue;
  const n = rnd() < 0.6 ? (rnd() < 0.4 ? 2 : 1) : 0;
  for (let k = 0; k < n; k++) {
    const p = pool[Math.floor(rnd() * pool.length)];
    rows.push({ tanggal: ymd(day), judul: p[0], tempat: p[1], kategori: p[2], jam_mulai: p[3], jam_selesai: p[4], selesai: rnd() < 0.85 });
  }
}
const papan: [string, string, string, boolean, string, string, KategoriKey, string, string][] = [
  ["2026-12-17", "09:00", "12:00", false, "Kunjungan RSUD Siti Fatimah", "Aula Yudistira", "acara", "MC: Humas", ""],
  ["2026-12-19", "08:00", "10:00", true, "Lomba Mom & Kids KIA", "KIA", "acara", "MC: Humas", ""],
  ["2026-12-20", "08:00", "10:00", true, "Seminar NOC", "Aula Djelantik", "acara", "", ""],
  ["2026-12-21", "13:00", "16:00", false, "Diskusi BMN dengan RS Marzoeki Mahdi", "Aula Yudistira", "rapat", "MC: Humas", ""],
  ["2026-12-21", "09:00", "11:00", false, "FKP (Forum Konsultasi Publik)", "Menyusul", "rapat", "Tentatif", "Tanggal tentatif: 21/12 atau 28/12"],
  ["2026-12-22", "07:00", "08:00", false, "Upacara bendera", "Menyusul", "acara", "", ""],
  ["2026-12-22", "08:30", "10:30", true, "HUT KIA", "KIA", "acara", "MC: Humas", ""],
  ["2026-12-23", "08:00", "10:00", true, "Kunjungan DPD PSSI", "Aula Yudistira", "acara", "MC: Humas", ""],
  ["2026-12-30", "07:00", "09:00", true, "Upacara bendera & HUT RS Ngoerah", "Aula Djelantik", "acara", "MC: Humas", ""],
  ["2027-01-12", "09:00", "12:00", false, "Kunjungan SMK Wiyata Husada", "Menyusul", "acara", "", ""],
];
papan.forEach(([tanggal, jam_mulai, jam_selesai, sampai_selesai, judul, tempat, kategori, keterangan, catatan]) =>
  rows.push({ tanggal, jam_mulai, jam_selesai, sampai_selesai, judul, tempat, kategori, keterangan, catatan }),
);

// Insert massal memakai gabungan kolom: kolom yang tidak diisi harus diberi nilai eksplisit.
const lengkap = rows.map((r) => ({ sampai_selesai: false, keterangan: "", catatan: "", selesai: false, ...r }));
const { error } = await adminClient().from("kegiatan").insert(lengkap);
if (error) throw error;
console.log(`${rows.length} contoh kegiatan dimasukkan (sampai ${pad(T.getDate())}/${pad(T.getMonth() + 1)}).`);
