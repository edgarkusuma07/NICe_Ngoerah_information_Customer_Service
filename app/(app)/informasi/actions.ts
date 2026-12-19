"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bisaKelolaInfo, getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Hasil = { ok: true } | { ok: false; error: string };

const gagal = (error: string): Hasil => ({ ok: false, error });
const teks = (max: number) => z.string().trim().max(max);
const wajib = (label: string, max: number) => z.string().trim().min(1, `${label} wajib diisi.`).max(max, `${label} maksimal ${max} karakter.`);
const idOpsional = z.uuid().nullable();

/** Hanya Humas & admin; RLS di database juga menolak pengguna lain. */
async function klien() {
  const u = await getCurrentUser();
  if (!u || !bisaKelolaInfo(u)) return null;
  return createClient();
}

function selesai(error: { message: string } | null, pesan = "Gagal menyimpan."): Hasil {
  if (error) return gagal(error.message.includes("duplicate") ? "Nama sudah dipakai." : pesan);
  revalidatePath("/informasi");
  return { ok: true };
}

// ───────── Informasi (tanya-jawab) ─────────
const artikel = z.object({
  kategori_id: idOpsional,
  judul: wajib("Pertanyaan/judul", 160),
  jawaban: wajib("Jawaban", 4000),
  kata_kunci: teks(300),
  sumber: teks(300),
  perlu_cek: z.boolean(),
});
export type InputArtikel = z.input<typeof artikel>;

export async function simpanArtikel(id: string | null, input: InputArtikel): Promise<Hasil> {
  const sb = await klien();
  if (!sb) return gagal("Hanya Humas atau admin yang boleh mengubah informasi.");
  const v = artikel.safeParse(input);
  if (!v.success) return gagal(v.error.issues[0]?.message ?? "Data tidak valid.");
  if (id && !z.uuid().safeParse(id).success) return gagal("ID tidak valid.");
  const { error } = id ? await sb.from("info_artikel").update(v.data).eq("id", id) : await sb.from("info_artikel").insert(v.data);
  return selesai(error);
}

// ───────── Direktori unit ─────────
const unit = z.object({
  nama: wajib("Nama unit", 100),
  lokasi: teks(150),
  telepon: teks(100),
  pic: teks(100),
  jam_layanan: teks(150),
  keterangan: teks(500),
});
export type InputUnit = z.input<typeof unit>;

export async function simpanUnit(id: string | null, input: InputUnit): Promise<Hasil> {
  const sb = await klien();
  if (!sb) return gagal("Hanya Humas atau admin yang boleh mengubah direktori.");
  const v = unit.safeParse(input);
  if (!v.success) return gagal(v.error.issues[0]?.message ?? "Data tidak valid.");
  if (id && !z.uuid().safeParse(id).success) return gagal("ID tidak valid.");
  const { error } = id ? await sb.from("info_unit").update(v.data).eq("id", id) : await sb.from("info_unit").insert(v.data);
  return selesai(error);
}

// ───────── Pengumuman ─────────
const tgl = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid.");
const pengumuman = z
  .object({ isi: wajib("Isi pengumuman", 300), mulai: tgl, sampai: tgl, penting: z.boolean() })
  .refine((p) => p.sampai >= p.mulai, "Tanggal selesai tidak boleh sebelum tanggal mulai.");
export type InputPengumuman = z.input<typeof pengumuman>;

export async function simpanPengumuman(id: string | null, input: InputPengumuman): Promise<Hasil> {
  const sb = await klien();
  if (!sb) return gagal("Hanya Humas atau admin yang boleh membuat pengumuman.");
  const v = pengumuman.safeParse(input);
  if (!v.success) return gagal(v.error.issues[0]?.message ?? "Data tidak valid.");
  if (id && !z.uuid().safeParse(id).success) return gagal("ID tidak valid.");
  const { error } = id ? await sb.from("info_pengumuman").update(v.data).eq("id", id) : await sb.from("info_pengumuman").insert(v.data);
  return selesai(error);
}

// ───────── Kategori ─────────
const kategori = z.object({ nama: wajib("Nama kategori", 60), urutan: z.number().int().min(0).max(999) });
export type InputKategori = z.input<typeof kategori>;

export async function simpanKategori(id: string | null, input: InputKategori): Promise<Hasil> {
  const sb = await klien();
  if (!sb) return gagal("Hanya Humas atau admin yang boleh mengubah kategori.");
  const v = kategori.safeParse(input);
  if (!v.success) return gagal(v.error.issues[0]?.message ?? "Data tidak valid.");
  if (id && !z.uuid().safeParse(id).success) return gagal("ID tidak valid.");
  const { error } = id ? await sb.from("info_kategori").update(v.data).eq("id", id) : await sb.from("info_kategori").insert(v.data);
  return selesai(error);
}

// ───────── Hapus ─────────
const TABEL = { artikel: "info_artikel", unit: "info_unit", pengumuman: "info_pengumuman", kategori: "info_kategori" } as const;

export async function hapusInfo(jenis: keyof typeof TABEL, id: string): Promise<Hasil> {
  const sb = await klien();
  if (!sb) return gagal("Hanya Humas atau admin yang boleh menghapus.");
  if (!(jenis in TABEL) || !z.uuid().safeParse(id).success) return gagal("Data tidak valid.");
  const { error } = await sb.from(TABEL[jenis]).delete().eq("id", id);
  return selesai(error, "Gagal menghapus.");
}
