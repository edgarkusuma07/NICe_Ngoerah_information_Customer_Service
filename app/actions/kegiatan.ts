"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { KATEGORI_KEYS, mins, pad, type Kegiatan } from "@/lib/kegiatan";

export type Hasil<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const jam = z.string().regex(/^\d{2}:\d{2}$/, "Format jam tidak valid.");
const schema = z
  .object({
    id: z.uuid().optional().or(z.literal("")),
    judul: z.string().trim().min(1, "Nama kegiatan wajib diisi.").max(120, "Nama kegiatan maksimal 120 karakter."),
    tempat: z.string().trim().min(1, "Lokasi wajib diisi.").max(80, "Lokasi maksimal 80 karakter."),
    tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
    mulai: jam,
    akhir: jam,
    sampaiSelesai: z.boolean(),
    kategori: z.enum(KATEGORI_KEYS as [string, ...string[]]),
    keterangan: z.string().trim().max(120, "Keterangan maksimal 120 karakter."),
    catatan: z.string().trim().max(1000, "Catatan maksimal 1000 karakter."),
    selesai: z.boolean(),
  })
  .refine((v) => v.sampaiSelesai || mins(v.akhir) > mins(v.mulai), { message: "Jam selesai harus setelah jam mulai.", path: ["akhir"] });

export type KegiatanInput = z.input<typeof schema>;

function keRow(v: z.output<typeof schema>) {
  // Untuk "sampai selesai", jam selesai disimpan perkiraan +2 jam (dipakai timeline & durasi).
  const akhir = v.sampaiSelesai ? (() => { const e = Math.min(mins(v.mulai) + 120, 23 * 60 + 59); return `${pad(Math.floor(e / 60))}:${pad(e % 60)}`; })() : v.akhir;
  return {
    judul: v.judul, tempat: v.tempat, tanggal: v.tanggal, jam_mulai: v.mulai, jam_selesai: akhir,
    sampai_selesai: v.sampaiSelesai, kategori: v.kategori as Kegiatan["kategori"], keterangan: v.keterangan, catatan: v.catatan, selesai: v.selesai,
  };
}

async function butuhLogin() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sesi berakhir. Silakan masuk kembali.");
  return user;
}

export async function simpanKegiatan(input: KegiatanInput): Promise<Hasil<{ id: string }>> {
  await butuhLogin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const supabase = await createClient();
  const row = keRow(parsed.data);
  const id = parsed.data.id || undefined;
  const q = id ? supabase.from("kegiatan").update(row).eq("id", id).select("id").single() : supabase.from("kegiatan").insert(row).select("id").single();
  const { data, error } = await q;
  if (error || !data) return { ok: false, error: "Gagal menyimpan kegiatan." };
  revalidatePath("/", "layout");
  return { ok: true, data: { id: data.id } };
}

export async function setSelesai(id: string, selesai: boolean): Promise<Hasil> {
  await butuhLogin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "ID tidak valid." };
  const supabase = await createClient();
  const { error } = await supabase.from("kegiatan").update({ selesai }).eq("id", id);
  if (error) return { ok: false, error: "Gagal mengubah status." };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function hapusKegiatan(id: string): Promise<Hasil> {
  await butuhLogin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "ID tidak valid." };
  const supabase = await createClient();
  const { error } = await supabase.from("kegiatan").delete().eq("id", id);
  if (error) return { ok: false, error: "Gagal menghapus kegiatan." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Mengembalikan kegiatan yang baru dihapus (tombol Urungkan). */
export async function pulihkanKegiatan(input: KegiatanInput & { id: string }): Promise<Hasil> {
  await butuhLogin();
  const parsed = schema.safeParse(input);
  if (!parsed.success || !parsed.data.id) return { ok: false, error: "Data tidak valid." };
  const supabase = await createClient();
  const { error } = await supabase.from("kegiatan").insert({ id: parsed.data.id, ...keRow(parsed.data) });
  if (error) return { ok: false, error: "Gagal mengembalikan kegiatan." };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function simpanJudulPapan(nilai: string): Promise<Hasil> {
  await butuhLogin();
  const v = nilai.trim().slice(0, 200);
  if (!v) return { ok: false, error: "Judul tidak boleh kosong." };
  const supabase = await createClient();
  const { error } = await supabase.from("pengaturan").update({ nilai: v, updated_at: new Date().toISOString() }).eq("kunci", "judul_papan");
  if (error) return { ok: false, error: "Gagal menyimpan judul." };
  revalidatePath("/papan");
  return { ok: true };
}
