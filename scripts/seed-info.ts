/**
 * Isi awal Bank Informasi dari website resmi https://rsngoerah.go.id (dibaca Desember 2026).
 * Aman dijalankan ulang: kategori/informasi/unit dengan nama yang sama dilewati.
 * Informasi yang belum pasti diberi tanda "Perlu dicek" supaya Humas memverifikasi.
 *
 *   npm run seed:info
 */
import { adminClient } from "./client";

const WEB = "https://rsngoerah.go.id";

const KATEGORI = [
  "Umum & kontak",
  "Pendaftaran & janji temu",
  "Pembiayaan (BPJS & asuransi)",
  "Rawat jalan & poliklinik",
  "Rawat inap & kunjungan",
  "Gawat darurat (IGD)",
  "Layanan penunjang",
  "Pengaduan & informasi publik",
];

type A = { kat: string; judul: string; jawaban: string; kata_kunci?: string; sumber?: string; perlu_cek?: boolean };

const ARTIKEL: A[] = [
  // ── Umum & kontak
  {
    kat: "Umum & kontak",
    judul: "Alamat RSUP Prof. Ngoerah",
    jawaban: "Jl. Diponegoro, Dauh Puri Klod, Kec. Denpasar Barat, Kota Denpasar, Bali 80113.\nPeta: https://maps.app.goo.gl/AaLPEv3EW5svyw6m8",
    kata_kunci: "lokasi, alamat, maps, peta, sanglah",
    sumber: `${WEB}/faq`,
  },
  {
    kat: "Umum & kontak",
    judul: "Nomor telepon, call center, dan WhatsApp rumah sakit",
    jawaban:
      "Telepon: (0361) 227911\nCall center: 1500122\nWhatsApp: 0821-5111-5505 (tercantum di halaman FAQ)\n\nCatatan: di beranda website tercantum juga WhatsApp 0851-0640-5474. Pastikan nomor yang aktif ke Humas.",
    kata_kunci: "telepon, telpon, nomor, kontak, hotline, wa, whatsapp, call center",
    sumber: `${WEB}/faq`,
    perlu_cek: true,
  },
  {
    kat: "Umum & kontak",
    judul: "Media sosial resmi",
    jawaban:
      "Instagram: https://instagram.com/sanglahhospitalbali\nFacebook: https://facebook.com/SANGLAHHOSPITALBALI1959\nYouTube: https://www.youtube.com/channel/UC1ZeH_Twu4nQdD_4JCeCAIA\nWebsite: https://rsngoerah.go.id",
    kata_kunci: "instagram, ig, facebook, fb, youtube, sosmed, website",
    sumber: WEB,
  },
  {
    kat: "Umum & kontak",
    judul: "Profil singkat rumah sakit",
    jawaban:
      "RSUP Prof. dr. I.G.N.G. Ngoerah (dulu RSUP Sanglah) adalah rumah sakit kelas A milik Kementerian Kesehatan, rumah sakit pendidikan, berstatus BLU, dengan sekitar 796 tempat tidur di lahan 13,5 hektare.",
    kata_kunci: "profil, sejarah, sanglah, kelas a, kemenkes",
    sumber: `${WEB}/profil-rumah-sakit`,
  },
  {
    kat: "Umum & kontak",
    judul: "Fasilitas untuk penyandang disabilitas",
    jawaban: "Tersedia lift dan toilet yang dapat diakses kursi roda. Petugas siap membantu pasien/pengunjung yang membutuhkan pendampingan.",
    kata_kunci: "disabilitas, kursi roda, difabel, lift",
    sumber: `${WEB}/faq`,
  },
  {
    kat: "Umum & kontak",
    judul: "Layanan pasien internasional",
    jawaban: "Rumah sakit menyediakan layanan pasien internasional, termasuk bantuan bahasa, visa medis, dan akomodasi.",
    kata_kunci: "internasional, asing, wna, foreigner, bahasa, visa",
    sumber: `${WEB}/faq`,
  },
  // ── Pendaftaran
  {
    kat: "Pendaftaran & janji temu",
    judul: "Cara membuat janji temu / daftar berobat",
    jawaban:
      "Pasien dapat mendaftar melalui:\n1. Website https://rsngoerah.go.id\n2. Pendaftaran online https://pendaftaran.rsupsanglah.com\n3. Aplikasi Klik Ngoerah (App Store / Play Store)\n4. Call center 1500122\n5. WhatsApp 0821-5111-5505\n\nPendaftaran online rawat jalan dibuka H-7 sampai H-1 sebelum tanggal kunjungan.",
    kata_kunci: "daftar, pendaftaran, janji, booking, online, antrean, antrian, klik ngoerah, aplikasi",
    sumber: `${WEB}/faq`,
  },
  {
    kat: "Pendaftaran & janji temu",
    judul: "Alur kedatangan pasien rawat jalan",
    jawaban:
      "1. Daftar online (H-7 s.d. H-1).\n2. Datang ke Lobby Utama untuk penerimaan dan skrining.\n3. Registrasi dan verifikasi di loket.\n4. Menuju poliklinik tujuan.\n\nSiapkan dokumen administrasi sesuai jenis pembiayaan (BPJS, umum, atau asuransi).",
    kata_kunci: "alur, prosedur, datang, lobby, loket, registrasi",
    sumber: `${WEB}/pelayanan-rawat-jalan`,
  },
  {
    kat: "Pendaftaran & janji temu",
    judul: "Jadwal praktik dokter",
    jawaban: "Jadwal dokter dapat dilihat di https://info.rsupsanglah.com/index.php/jadwal/dokter (ditautkan dari website resmi).",
    kata_kunci: "jadwal dokter, dokter praktik, dokter spesialis, praktek",
    sumber: WEB,
    perlu_cek: true,
  },
  // ── Pembiayaan
  {
    kat: "Pembiayaan (BPJS & asuransi)",
    judul: "Berobat dengan BPJS Kesehatan / JKN",
    jawaban:
      "Pelayanan pasien BPJS Kesehatan/JKN mengikuti hak kepesertaan, ketentuan penjaminan, dan prosedur rujukan yang berlaku (umumnya perlu rujukan dari faskes sebelumnya). Bawa kartu JKN/KTP dan surat rujukan.",
    kata_kunci: "bpjs, jkn, kis, rujukan, faskes",
    sumber: `${WEB}/pelayanan-rawat-jalan`,
    perlu_cek: true,
  },
  {
    kat: "Pembiayaan (BPJS & asuransi)",
    judul: "Pasien umum dan asuransi swasta",
    jawaban:
      "Pasien umum/mandiri dikenakan tarif resmi rumah sakit yang berlaku. Pasien asuransi swasta atau penjamin perusahaan dilayani sesuai kerja sama dengan rumah sakit. Daftar asuransi rekanan: https://rsngoerah.go.id/asuransi",
    kata_kunci: "umum, mandiri, tarif, biaya, asuransi, perusahaan, rekanan",
    sumber: `${WEB}/pelayanan-rawat-jalan`,
  },
  // ── Rawat jalan
  {
    kat: "Rawat jalan & poliklinik",
    judul: "Jam layanan poliklinik",
    jawaban:
      "Senin–Kamis: 08.00–16.00 WITA\nJumat: 08.00–15.30 WITA\nSabtu, Minggu, dan libur nasional: tutup (kecuali gawat darurat melalui IGD).",
    kata_kunci: "jam buka, jam poli, poliklinik, rawat jalan, buka jam berapa",
    sumber: `${WEB}/faq`,
    perlu_cek: true,
  },
  {
    kat: "Rawat jalan & poliklinik",
    judul: "Daftar layanan poliklinik spesialis",
    jawaban:
      "Rawat jalan melayani antara lain: penyakit dalam, bedah, jantung, anak, kebidanan & kandungan, mata, THT, kulit & kelamin, saraf, ortopedi, kesehatan jiwa, serta spesialis/subspesialis lainnya.",
    kata_kunci: "poli, poliklinik, spesialis, mata, tht, anak, jantung, kandungan, saraf, kulit, jiwa, ortopedi",
    sumber: `${WEB}/pelayanan-rawat-jalan`,
  },
  {
    kat: "Rawat jalan & poliklinik",
    judul: "Poliklinik Eksekutif Wing Amerta",
    jawaban: "Wing Amerta (layanan eksekutif) buka Senin–Sabtu pukul 08.00–20.00 WITA.",
    kata_kunci: "wing amerta, eksekutif, vip, poli sore",
    sumber: `${WEB}/faq`,
  },
  // ── Rawat inap
  {
    kat: "Rawat inap & kunjungan",
    judul: "Kelas kamar rawat inap",
    jawaban: "Tersedia kamar Kelas 3, Kelas 2, Kelas 1, VIP, dan VVIP.",
    kata_kunci: "kamar, kelas, vip, vvip, rawat inap, opname",
    sumber: `${WEB}/faq`,
  },
  {
    kat: "Rawat inap & kunjungan",
    judul: "Jam besuk pasien rawat inap",
    jawaban: "Belum tercantum di website. Humas: mohon isi jam besuk dan tata tertib kunjungan yang berlaku.",
    kata_kunci: "besuk, jenguk, kunjungan, jam kunjung, visiting",
    perlu_cek: true,
  },
  // ── IGD
  {
    kat: "Gawat darurat (IGD)",
    judul: "Layanan IGD 24 jam",
    jawaban:
      "IGD buka 24 jam setiap hari. Dokter spesialis bedah, obgyn, penyakit dalam, anak, anestesi, dan radiologi bertugas di tempat 24 jam; spesialis lain on-call.\nPasien ditangani berdasarkan triase (prioritas 1–3); keputusan rawat inap diambil setelah evaluasi dokter.\n\nDarurat: SPGDT 119. Telepon RS: (0361) 227911.",
    kata_kunci: "igd, ugd, darurat, emergency, gawat, 24 jam, triase",
    sumber: `${WEB}/pelayanan-gawat-darurat-24-jam`,
  },
  {
    kat: "Gawat darurat (IGD)",
    judul: "Dokumen yang dibawa ke IGD / pasien rujukan",
    jawaban:
      "Bawa surat rujukan atau resume medis, hasil pemeriksaan penunjang, KTP/KK, dan kartu JKN (bila ada). Faskes yang merujuk pasien perlu berkoordinasi dulu dengan Command Center RS.",
    kata_kunci: "rujukan, igd, dokumen, syarat, command center",
    sumber: `${WEB}/pelayanan-gawat-darurat-24-jam`,
  },
  {
    kat: "Gawat darurat (IGD)",
    judul: "Ambulans",
    jawaban: "SPGDT: 119\nAmbulans BPBD Kota Denpasar: (0361) 223333 / 112\nRS melayani ambulans rujukan antar-faskes 24 jam.",
    kata_kunci: "ambulans, ambulance, jemput pasien",
    sumber: `${WEB}/pelayanan-gawat-darurat-24-jam`,
  },
  // ── Penunjang
  {
    kat: "Layanan penunjang",
    judul: "Jam layanan radioterapi dan kemoterapi",
    jawaban: "Radioterapi: Senin–Jumat 07.30–20.30 WITA\nKemoterapi (ODC): Senin–Sabtu 07.30–20.00 WITA",
    kata_kunci: "radioterapi, kemoterapi, kemo, kanker, odc",
    sumber: `${WEB}/faq`,
  },
  {
    kat: "Layanan penunjang",
    judul: "Pemeriksaan radiologi dan laboratorium",
    jawaban: "Tersedia layanan radiologi (rontgen, CT scan, MRI) dan Laboratorium Terpadu. Persiapan pemeriksaan radiologi dijelaskan di website RS.",
    kata_kunci: "radiologi, rontgen, ct scan, mri, lab, laboratorium, cek darah",
    sumber: `${WEB}/faq`,
  },
  {
    kat: "Layanan penunjang",
    judul: "Pusat layanan unggulan",
    jawaban:
      "Pusat Jantung Terpadu, Pusat Kanker Terpadu, Kesehatan Ibu & Anak (PONEK, NICU, PICU), Ngoerah Orthopaedic Centre (ortopedi & bedah tulang), Estetik & Kecantikan, dan Poliklinik Eksekutif Wing Amerta.",
    kata_kunci: "unggulan, jantung, kanker, ibu anak, ortopedi, estetik, kecantikan",
    sumber: WEB,
  },
  // ── Pengaduan
  {
    kat: "Pengaduan & informasi publik",
    judul: "Cara menyampaikan pengaduan, kritik, dan saran",
    jawaban:
      "Pengaduan dapat disampaikan langsung ke petugas, Layanan Pelanggan, Humas, atau unit Pengaduan Rumah Sakit. Secara online bisa melalui SP4N-LAPOR! https://www.lapor.go.id\nSurvei kepuasan: https://survey.rsupsanglah.com",
    kata_kunci: "pengaduan, komplain, keluhan, kritik, saran, lapor, survei",
    sumber: `${WEB}/saluran-kritik-saran-dan-pengaduan`,
  },
  {
    kat: "Pengaduan & informasi publik",
    judul: "Permintaan informasi publik (PPID)",
    jawaban: "Permintaan informasi publik dilayani PPID RS: https://ppid.profngoerahhospitalbali.com",
    kata_kunci: "ppid, informasi publik, permohonan informasi, keterbukaan",
    sumber: WEB,
    perlu_cek: true,
  },
];

const UNIT = [
  { nama: "Instalasi Gawat Darurat (IGD)", jam_layanan: "24 jam", telepon: "(0361) 227911 · SPGDT 119", keterangan: "Rujukan dari faskes lain berkoordinasi dengan Command Center." },
  { nama: "Call Center RS", jam_layanan: "Layanan pelanggan 24/7", telepon: "1500122", keterangan: "Pendaftaran, informasi umum." },
  { nama: "Humas & Layanan Pelanggan", telepon: "", keterangan: "Pengaduan, kritik, saran, dan informasi umum. Lengkapi ekstensi & PIC." },
  { nama: "PPID", keterangan: "https://ppid.profngoerahhospitalbali.com" },
  { nama: "Poliklinik Eksekutif Wing Amerta", jam_layanan: "Senin–Sabtu 08.00–20.00 WITA" },
  { nama: "Radioterapi", jam_layanan: "Senin–Jumat 07.30–20.30 WITA" },
  { nama: "Kemoterapi (ODC)", jam_layanan: "Senin–Sabtu 07.30–20.00 WITA" },
];

async function main() {
  const db = adminClient();

  const { data: adaKat, error: e0 } = await db.from("info_kategori").select("id, nama");
  if (e0) throw new Error("Tabel info_kategori belum ada. Jalankan migrasi 20261219000100_bank_informasi.sql dulu. " + e0.message);
  const idKat = new Map((adaKat ?? []).map((k) => [k.nama, k.id]));
  const katBaru = KATEGORI.map((nama, i) => ({ nama, urutan: i + 1 })).filter((k) => !idKat.has(k.nama));
  if (katBaru.length) {
    const { data, error } = await db.from("info_kategori").insert(katBaru).select("id, nama");
    if (error) throw error;
    data.forEach((k) => idKat.set(k.nama, k.id));
  }

  const { data: adaArt } = await db.from("info_artikel").select("judul");
  const sudah = new Set((adaArt ?? []).map((a) => a.judul));
  const artBaru = ARTIKEL.filter((a) => !sudah.has(a.judul)).map((a) => ({
    kategori_id: idKat.get(a.kat) ?? null,
    judul: a.judul,
    jawaban: a.jawaban,
    kata_kunci: a.kata_kunci ?? "",
    sumber: a.sumber ?? "",
    perlu_cek: a.perlu_cek ?? false,
  }));
  if (artBaru.length) {
    const { error } = await db.from("info_artikel").insert(artBaru);
    if (error) throw error;
  }

  const { data: adaUnit } = await db.from("info_unit").select("nama");
  const unitAda = new Set((adaUnit ?? []).map((u) => u.nama));
  // Insert banyak baris sekaligus mengisi kolom yang tidak ada dengan null, jadi lengkapi semua kolom.
  const unitBaru = UNIT.filter((u) => !unitAda.has(u.nama)).map((u) => ({
    lokasi: "",
    telepon: "",
    pic: "",
    jam_layanan: "",
    keterangan: "",
    ...u,
  }));
  if (unitBaru.length) {
    const { error } = await db.from("info_unit").insert(unitBaru);
    if (error) throw error;
  }

  console.log(`Kategori baru: ${katBaru.length} · Informasi baru: ${artBaru.length} · Unit baru: ${unitBaru.length}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
