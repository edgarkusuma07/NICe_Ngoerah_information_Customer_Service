// Tipe, label, dan perhitungan kegiatan. Dipakai di server dan klien (tanpa import server).
import type { Database } from "@/lib/database.types";

export type KategoriKey = Database["public"]["Enums"]["kategori_kegiatan"];
export type StatusKey = "rencana" | "terlambat" | "selesai";
type Row = Database["public"]["Tables"]["kegiatan"]["Row"];

export type Kegiatan = {
  id: string;
  judul: string;
  tempat: string;
  tanggal: string; // YYYY-MM-DD
  mulai: string; // HH:MM
  akhir: string; // HH:MM
  sampaiSelesai: boolean;
  kategori: KategoriKey;
  keterangan: string;
  catatan: string;
  selesai: boolean;
  dibuatOleh: string | null; // nama pencatat
};

export const KATEGORI: Record<KategoriKey, { n: string; c: string }> = {
  rapat: { n: "Rapat", c: "#135c36" },
  hukum: { n: "Kajian hukum", c: "#c2410c" },
  kontrak: { n: "Perjanjian", c: "#d18a06" },
  publikasi: { n: "Publikasi", c: "#2563eb" },
  pengaduan: { n: "Pengaduan", c: "#0e9f8e" },
  acara: { n: "Acara", c: "#be185d" },
  lainnya: { n: "Lainnya", c: "#64748b" },
};
export const KATEGORI_KEYS = Object.keys(KATEGORI) as KategoriKey[];

export const STATUS: Record<StatusKey, { n: string; c: string }> = {
  rencana: { n: "Direncanakan", c: "#2563eb" },
  terlambat: { n: "Terlambat", c: "#dc2626" },
  selesai: { n: "Selesai", c: "#1f9d55" },
};

export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/* ───────────── Tanggal (zona WITA, Asia/Makassar) ───────────── */
export const TZ = "Asia/Makassar";
export const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const pd = (s: string) => {
  const [a, b, c] = s.split("-").map(Number);
  return new Date(a, b - 1, c);
};
export const addD = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const senin = (d: Date) => addD(d, -((d.getDay() + 6) % 7));
export const mins = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const isYmd = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Tanggal & jam sekarang di WITA. */
export function sekarangWita(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const tanggal = `${p.year}-${p.month}-${p.day}`;
  const jam = `${p.hour}:${p.minute}`;
  return { tanggal, jam, stamp: `${tanggal} ${jam}` };
}
/** Tanggal hari ini (WITA) sebagai Date lokal tengah malam. */
export const hariIni = () => pd(sekarangWita().tanggal);

export const fmtPanjang = (d: Date) => `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
export const fmtPendek = (d: Date) => `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}`;
export const fmtD = (s: string) => {
  const d = pd(s);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
export const fmtJam = (h: number) => String(Math.round(h * 10) / 10).replace(".", ",");

/* ───────────── Kegiatan ───────────── */
export function dariRow(r: Row, nama?: Map<string, string>): Kegiatan {
  return {
    id: r.id,
    judul: r.judul,
    tempat: r.tempat,
    tanggal: r.tanggal,
    mulai: r.jam_mulai.slice(0, 5),
    akhir: r.jam_selesai.slice(0, 5),
    sampaiSelesai: r.sampai_selesai,
    kategori: r.kategori,
    keterangan: r.keterangan,
    catatan: r.catatan,
    selesai: r.selesai,
    dibuatOleh: (r.dibuat_oleh && nama?.get(r.dibuat_oleh)) || null,
  };
}

export const waktu = (a: Kegiatan) => (a.sampaiSelesai ? `${a.mulai} – selesai` : `${a.mulai}–${a.akhir}`);
export const durasi = (a: Kegiatan) => Math.max(0, (mins(a.akhir) - mins(a.mulai)) / 60);
export const urut = (a: Kegiatan, b: Kegiatan) => (a.tanggal + a.mulai).localeCompare(b.tanggal + b.mulai);

/** Direncanakan → Terlambat otomatis bila waktu selesai sudah lewat dan belum ditandai selesai. */
export function statusOf(a: Kegiatan, stamp: string): StatusKey {
  if (a.selesai) return "selesai";
  return `${a.tanggal} ${a.sampaiSelesai ? "23:59" : a.akhir}` < stamp ? "terlambat" : "rencana";
}

/* ───────────── Periode & rekap (monitoring + ekspor) ───────────── */
export type FilterMonitoring = { periode: string; dari: string; sampai: string; kategori: string; status: string; q: string };

export function bacaFilter(sp: Record<string, string | string[] | undefined>): FilterMonitoring {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  return { periode: s("periode") || "bulan", dari: s("dari"), sampai: s("sampai"), kategori: s("kategori"), status: s("status"), q: s("q") };
}

export function periode(f: FilterMonitoring, today = hariIni()) {
  const y = today.getFullYear(),
    m = today.getMonth();
  let a: Date, b: Date;
  if (f.periode === "lalu") [a, b] = [new Date(y, m - 1, 1), new Date(y, m, 0)];
  else if (f.periode === "3" || f.periode === "6") [a, b] = [new Date(y, m - (+f.periode - 1), 1), new Date(y, m + 1, 0)];
  else if (f.periode === "tahun") [a, b] = [new Date(y, 0, 1), new Date(y, 11, 31)];
  else if (f.periode === "kustom") {
    a = isYmd(f.dari) ? pd(f.dari) : new Date(y, m, 1);
    b = isYmd(f.sampai) ? pd(f.sampai) : new Date(y, m + 1, 0);
    if (b < a) [a, b] = [b, a];
  } else [a, b] = [new Date(y, m, 1), new Date(y, m + 1, 0)];
  const akhirBulan = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const label =
    a.getDate() === 1 && b.getDate() === akhirBulan(b)
      ? a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
        ? `${BULAN[a.getMonth()]} ${a.getFullYear()}`
        : `${BULAN[a.getMonth()]} ${a.getFullYear()} – ${BULAN[b.getMonth()]} ${b.getFullYear()}`
      : `${fmtD(ymd(a))} – ${fmtD(ymd(b))}`;
  return { a, b, dari: ymd(a), sampai: ymd(b), label };
}

export type BarisRekap = Kegiatan & { status: StatusKey };

export function rekap(list: Kegiatan[], f: FilterMonitoring, stamp: string) {
  const q = f.q.trim().toLowerCase();
  const L: BarisRekap[] = list
    .map((x) => ({ ...x, status: statusOf(x, stamp) }))
    .filter(
      (x) =>
        (!f.kategori || x.kategori === f.kategori) &&
        (!f.status || x.status === f.status) &&
        (!q || `${x.judul} ${x.tempat} ${x.keterangan} ${x.catatan}`.toLowerCase().includes(q)),
    )
    .sort(urut);
  const jumlah = { rencana: 0, terlambat: 0, selesai: 0 };
  L.forEach((x) => jumlah[x.status]++);
  const perKategori = KATEGORI_KEYS.map((k) => {
    const M = L.filter((x) => x.kategori === k);
    return {
      k,
      n: KATEGORI[k].n,
      rencana: M.filter((x) => x.status === "rencana").length,
      terlambat: M.filter((x) => x.status === "terlambat").length,
      selesai: M.filter((x) => x.status === "selesai").length,
      total: M.length,
      jam: M.reduce((z, x) => z + durasi(x), 0),
    };
  }).filter((r) => r.total);
  const jatuhTempo = jumlah.selesai + jumlah.terlambat;
  const tingkat = jatuhTempo ? Math.round((jumlah.selesai / jatuhTempo) * 100) : 0;
  return { L, jumlah, perKategori, tingkat };
}

export const barisEkspor = (L: BarisRekap[]) =>
  L.map((x, i) => [i + 1, fmtD(x.tanggal), HARI[pd(x.tanggal).getDay()], waktu(x), x.judul, KATEGORI[x.kategori].n, x.tempat, x.keterangan, STATUS[x.status].n, x.dibuatOleh ?? "", x.catatan]);
export const KOLOM_EKSPOR = ["No", "Tanggal", "Hari", "Waktu", "Kegiatan", "Kategori", "Tempat", "Keterangan", "Status", "Dicatat oleh", "Catatan"];
