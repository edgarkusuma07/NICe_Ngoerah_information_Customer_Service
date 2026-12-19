"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bisaIsiRekap, bisaKelolaInfo, getCurrentUser } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { sekarangWita } from "@/lib/kegiatan";
import type { StatusRekap } from "@/lib/rekap";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type Hasil<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const gagal = (error: string) => ({ ok: false as const, error });
const tgl = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const uuid = z.uuid();

/** Tambah (+n) atau koreksi (−n) angka satu kategori pada rekap tanggal tertentu. */
export async function tambahAngka(tanggal: string, kategoriId: string, jumlah: number): Promise<Hasil<{ id: string }>> {
  const u = await getCurrentUser();
  if (!u || !bisaIsiRekap(u)) return gagal("Anda tidak berhak mengisi rekap.");
  if (!tgl.safeParse(tanggal).success || !uuid.safeParse(kategoriId).success) return gagal("Data tidak valid.");
  if (!Number.isInteger(jumlah) || jumlah === 0 || Math.abs(jumlah) > 500) return gagal("Jumlah tidak valid.");
  if (tanggal > sekarangWita().tanggal) return gagal("Rekap untuk tanggal yang akan datang belum bisa diisi.");
  const sb = await createClient();
  const { data: k } = await sb.from("rekap_kategori").select("aktif").eq("id", kategoriId).maybeSingle();
  if (!k?.aktif) return gagal("Kategori tidak aktif.");
  const { data, error } = await sb.from("rekap_entri").insert({ tanggal, kategori_id: kategoriId, jumlah }).select("id").single();
  if (error) return gagal(error.message.includes("dikunci") ? "Rekap tanggal ini sudah dikunci." : error.message.includes("nol") ? "Angka tidak boleh kurang dari nol." : "Gagal menyimpan.");
  revalidatePath("/rekap");
  return { ok: true, id: data.id };
}

/** Beri topik pada entri +1 yang baru saja dibuat (hanya oleh pembuatnya, maks. 15 menit). */
export async function aturTopik(entriId: string, topikId: string | null): Promise<Hasil> {
  const u = await getCurrentUser();
  if (!u || !bisaIsiRekap(u)) return gagal("Anda tidak berhak mengisi rekap.");
  if (!uuid.safeParse(entriId).success || (topikId && !uuid.safeParse(topikId).success)) return gagal("Data tidak valid.");
  const admin = createAdminClient();
  const { data: e } = await admin.from("rekap_entri").select("dibuat_oleh, created_at, tanggal, jumlah").eq("id", entriId).maybeSingle();
  if (!e || e.dibuat_oleh !== u.id || e.jumlah <= 0) return gagal("Entri tidak ditemukan.");
  if (Date.now() - new Date(e.created_at).getTime() > 15 * 60_000) return gagal("Topik hanya bisa diberikan sesaat setelah mencatat.");
  const { data: h } = await admin.from("rekap_harian").select("status").eq("tanggal", e.tanggal).maybeSingle();
  if (h?.status !== "draft") return gagal("Rekap tanggal ini sudah dikunci.");
  const { error } = await admin.from("rekap_entri").update({ topik_id: topikId }).eq("id", entriId);
  if (error) return gagal("Gagal menyimpan topik.");
  revalidatePath("/rekap");
  return { ok: true };
}

export type AksiStatus = "kunci" | "buka" | "verifikasi" | "batal";

/**
 * Alur status: draft → dikunci (petugas) → terverifikasi (Humas/admin).
 * Humas/admin bisa membuka kunci (kembali ke draft) atau membatalkan verifikasi.
 */
export async function ubahStatus(tanggal: string, aksi: AksiStatus): Promise<Hasil> {
  const u = await getCurrentUser();
  if (!u || !bisaIsiRekap(u)) return gagal("Anda tidak berhak mengubah rekap.");
  if (!tgl.safeParse(tanggal).success) return gagal("Tanggal tidak valid.");
  const pengelola = bisaKelolaInfo(u);
  if (aksi !== "kunci" && !pengelola) return gagal("Hanya Humas atau admin yang boleh melakukan ini.");
  if (tanggal > sekarangWita().tanggal) return gagal("Tanggal belum berjalan.");

  const admin = createAdminClient();
  await admin.from("rekap_harian").upsert({ tanggal }, { onConflict: "tanggal", ignoreDuplicates: true });
  const { data: h } = await admin.from("rekap_harian").select("status").eq("tanggal", tanggal).single();
  const now = new Date().toISOString();
  const aturan: Record<AksiStatus, { dari: StatusRekap; ubah: Database["public"]["Tables"]["rekap_harian"]["Update"]; salah: string }> = {
    kunci: { dari: "draft", ubah: { status: "dikunci", dikunci_oleh: u.id, dikunci_pada: now }, salah: "Rekap ini sudah dikunci." },
    buka: { dari: "dikunci", ubah: { status: "draft", dikunci_oleh: null, dikunci_pada: null }, salah: "Hanya rekap berstatus Dikunci yang bisa dibuka." },
    verifikasi: { dari: "dikunci", ubah: { status: "terverifikasi", diverifikasi_oleh: u.id, diverifikasi_pada: now }, salah: "Kunci rekap dulu sebelum diverifikasi." },
    batal: { dari: "terverifikasi", ubah: { status: "dikunci", diverifikasi_oleh: null, diverifikasi_pada: null }, salah: "Rekap belum diverifikasi." },
  };
  const a = aturan[aksi];
  if (!a || h?.status !== a.dari) return gagal(a?.salah ?? "Aksi tidak dikenal.");
  const { error } = await admin.from("rekap_harian").update(a.ubah).eq("tanggal", tanggal).eq("status", a.dari);
  if (error) return gagal("Gagal mengubah status.");
  revalidatePath("/rekap");
  return { ok: true };
}

// ───────── Kategori rekap (Humas/admin) ─────────
const kategori = z.object({
  nama: z.string().trim().min(1, "Nama kategori wajib diisi.").max(60),
  kelompok: z.string().trim().min(1, "Kelompok wajib diisi.").max(40),
  urutan: z.number().int().min(0).max(999),
  pakai_topik: z.boolean(),
  aktif: z.boolean(),
});
export type InputKategoriRekap = z.input<typeof kategori>;

export async function simpanKategoriRekap(id: string | null, input: InputKategoriRekap): Promise<Hasil> {
  const u = await getCurrentUser();
  if (!u || !bisaKelolaInfo(u)) return gagal("Hanya Humas atau admin yang boleh mengubah kategori.");
  const v = kategori.safeParse(input);
  if (!v.success) return gagal(v.error.issues[0]?.message ?? "Data tidak valid.");
  if (id && !uuid.safeParse(id).success) return gagal("ID tidak valid.");
  const sb = await createClient();
  const { error } = id ? await sb.from("rekap_kategori").update(v.data).eq("id", id) : await sb.from("rekap_kategori").insert(v.data);
  if (error) return gagal(error.message.includes("duplicate") ? "Nama kategori sudah dipakai." : "Gagal menyimpan.");
  revalidatePath("/rekap");
  return { ok: true };
}

export async function hapusKategoriRekap(id: string): Promise<Hasil> {
  const u = await getCurrentUser();
  if (!u || !bisaKelolaInfo(u)) return gagal("Hanya Humas atau admin yang boleh menghapus kategori.");
  if (!uuid.safeParse(id).success) return gagal("ID tidak valid.");
  const sb = await createClient();
  const { error } = await sb.from("rekap_kategori").delete().eq("id", id);
  if (error) return gagal(error.code === "23503" ? "Kategori sudah punya angka tercatat. Nonaktifkan saja supaya riwayatnya tetap utuh." : "Gagal menghapus.");
  revalidatePath("/rekap");
  return { ok: true };
}
