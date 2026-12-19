// Rekap harian layanan: tipe & perhitungan (dipakai server dan klien).
import { addD, pd, ymd } from "@/lib/kegiatan";

export type StatusRekap = "draft" | "dikunci" | "terverifikasi";
export const STATUS_REKAP: Record<StatusRekap, { n: string; cls: string }> = {
  draft: { n: "Draft", cls: "" },
  dikunci: { n: "Dikunci", cls: "kunci" },
  terverifikasi: { n: "Terverifikasi", cls: "admin" },
};

export type KategoriRekap = { id: string; nama: string; kelompok: string; urutan: number; pakai_topik: boolean; aktif: boolean };
export type HarianRekap = {
  tanggal: string; status: StatusRekap; catatan: string;
  dikunci_oleh: string | null; dikunci_pada: string | null; diverifikasi_oleh: string | null; diverifikasi_pada: string | null;
};
export type EntriRekap = { tanggal: string; kategori_id: string; jumlah: number; topik_id: string | null; dibuat_oleh: string | null };

export type DataRekap = {
  dari: string;
  sampai: string;
  kategori: KategoriRekap[];
  harian: HarianRekap[];
  entri: EntriRekap[];
  topik: { id: string; nama: string }[];
  nama: Record<string, string>;
};

export type RingkasHari = { tanggal: string; angka: Record<string, number>; total: number; penginput: string[]; status: StatusRekap | null; h: HarianRekap | null };

/** Daftar tanggal dari..sampai (inklusif). */
export function rentang(dari: string, sampai: string) {
  const out: string[] = [];
  for (let d = pd(dari); ymd(d) <= sampai; d = addD(d, 1)) out.push(ymd(d));
  return out;
}

export function ringkas(D: DataRekap): Map<string, RingkasHari> {
  const m = new Map<string, RingkasHari>();
  const hari = new Map(D.harian.map((h) => [h.tanggal, h]));
  const orang = new Map<string, Set<string>>();
  for (const t of rentang(D.dari, D.sampai)) {
    const h = hari.get(t) ?? null;
    m.set(t, { tanggal: t, angka: {}, total: 0, penginput: [], status: h?.status ?? null, h });
  }
  for (const e of D.entri) {
    const r = m.get(e.tanggal);
    if (!r) continue;
    r.angka[e.kategori_id] = (r.angka[e.kategori_id] ?? 0) + e.jumlah;
    r.total += e.jumlah;
    if (e.dibuat_oleh && e.jumlah > 0) {
      if (!orang.has(e.tanggal)) orang.set(e.tanggal, new Set());
      orang.get(e.tanggal)!.add(D.nama[e.dibuat_oleh] ?? "—");
    }
  }
  for (const [t, s] of orang) m.get(t)!.penginput = [...s];
  return m;
}

/** Jumlah per kategori untuk seluruh periode. */
export function totalPerKategori(D: DataRekap) {
  const t: Record<string, number> = {};
  for (const e of D.entri) t[e.kategori_id] = (t[e.kategori_id] ?? 0) + e.jumlah;
  return t;
}

/** Topik yang paling sering ditanyakan (hanya entri +1 yang diberi topik). */
export function topikTerbanyak(D: DataRekap) {
  const n = new Map<string, number>();
  for (const e of D.entri) if (e.topik_id && e.jumlah > 0) n.set(e.topik_id, (n.get(e.topik_id) ?? 0) + e.jumlah);
  const nama = new Map(D.topik.map((t) => [t.id, t.nama]));
  return [...n.entries()].map(([id, v]) => ({ id, nama: nama.get(id) ?? "Topik terhapus", v })).sort((a, b) => b.v - a.v);
}

/** Kategori yang ditampilkan: yang aktif, ditambah yang nonaktif tetapi punya angka di periode ini. */
export function kategoriTampil(D: DataRekap) {
  const dipakai = new Set(D.entri.map((e) => e.kategori_id));
  return D.kategori.filter((k) => k.aktif || dipakai.has(k.id)).sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama));
}

export function kelompokkan(K: KategoriRekap[]) {
  const g = new Map<string, KategoriRekap[]>();
  for (const k of K) {
    if (!g.has(k.kelompok)) g.set(k.kelompok, []);
    g.get(k.kelompok)!.push(k);
  }
  return [...g.entries()];
}

export type PeriodeRekap = "7" | "30" | "bulan";
export function periodeRekap(tgl: string, p: PeriodeRekap) {
  const T = pd(tgl);
  if (p === "bulan") {
    const akhir = ymd(new Date(T.getFullYear(), T.getMonth() + 1, 0));
    return { dari: ymd(new Date(T.getFullYear(), T.getMonth(), 1)), sampai: akhir < tgl ? akhir : tgl };
  }
  return { dari: ymd(addD(T, -(Number(p) - 1))), sampai: tgl };
}
