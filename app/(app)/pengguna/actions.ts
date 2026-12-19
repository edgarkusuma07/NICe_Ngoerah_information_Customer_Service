"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type PenggunaState = { error?: string; ok?: string };

async function butuhAdmin() {
  const u = await getCurrentUser();
  if (!u || u.peran !== "admin") throw new Error("Hanya admin yang boleh mengelola pengguna.");
  return u;
}

const baru = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi.").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Format email tidak valid.")),
  password: z.string().min(8, "Password minimal 8 karakter.").max(72),
  peran: z.enum(["admin", "staf", "operator"]),
  bidang: z.enum(["hukum", "humas", ""]),
});

export async function tambahPengguna(_p: PenggunaState, fd: FormData): Promise<PenggunaState> {
  await butuhAdmin();
  const v = baru.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({ email: v.data.email, password: v.data.password, email_confirm: true });
  if (error || !data.user) return { error: error?.message.includes("already") ? "Email sudah terdaftar." : "Gagal membuat akun." };
  const { error: e2 } = await admin.from("profil").insert({ id: data.user.id, nama: v.data.nama, email: v.data.email, peran: v.data.peran, bidang: v.data.bidang || null });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "Gagal menyimpan profil." };
  }
  // Catatan password: hanya terlihat di dashboard Supabase (tabel kata_sandi), tidak di web.
  const { error: e3 } = await admin.from("kata_sandi").upsert({ id: data.user.id, email: v.data.email, kata_sandi: v.data.password, diperbarui_pada: new Date().toISOString() });
  if (e3) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "Gagal menyimpan catatan password. Pastikan migrasi tabel kata_sandi sudah dijalankan." };
  }
  revalidatePath("/pengguna");
  return { ok: `Akun ${v.data.nama} dibuat.` };
}

export type Hasil = { ok: true } | { ok: false; error: string };

const idValid = (id: string) => z.uuid().safeParse(id).success;

const ubahan = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi.").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Format email tidak valid.")),
  bidang: z.enum(["hukum", "humas", ""]),
  peran: z.enum(["admin", "staf", "operator"]),
  aktif: z.boolean(),
});
export type UbahanPengguna = z.input<typeof ubahan>;

/** Ubah data akun. Peran dan status akun sendiri tidak bisa diubah (mencegah admin terkunci). */
export async function ubahPengguna(id: string, input: UbahanPengguna): Promise<Hasil> {
  const me = await butuhAdmin();
  if (!idValid(id)) return { ok: false, error: "ID tidak valid." };
  const v = ubahan.safeParse(input);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message ?? "Data tidak valid." };
  const d = v.data;
  if (id === me.id && (d.peran !== "admin" || !d.aktif)) return { ok: false, error: "Peran dan status akun sendiri tidak bisa diubah." };
  const admin = createAdminClient();
  const { data: lama } = await admin.from("profil").select("email").eq("id", id).maybeSingle();
  if (!lama) return { ok: false, error: "Pengguna tidak ditemukan." };
  if (lama.email !== d.email) {
    const { error } = await admin.auth.admin.updateUserById(id, { email: d.email, email_confirm: true });
    if (error) return { ok: false, error: error.message.includes("already") ? "Email sudah dipakai akun lain." : "Gagal mengubah email." };
    await admin.from("kata_sandi").update({ email: d.email }).eq("id", id);
  }
  const { error } = await admin.from("profil").update({ nama: d.nama, email: d.email, bidang: d.bidang || null, peran: d.peran, aktif: d.aktif }).eq("id", id);
  if (error) return { ok: false, error: "Gagal menyimpan." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Ganti password akun (termasuk akun sendiri) dan perbarui catatan di tabel kata_sandi. */
export async function gantiPassword(id: string, password: string): Promise<Hasil> {
  await butuhAdmin();
  if (!idValid(id)) return { ok: false, error: "ID tidak valid." };
  const v = z.string().min(8, "Password minimal 8 karakter.").max(72, "Password maksimal 72 karakter.").safeParse(password);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message ?? "Password tidak valid." };
  const admin = createAdminClient();
  const { data: p } = await admin.from("profil").select("email").eq("id", id).maybeSingle();
  if (!p) return { ok: false, error: "Pengguna tidak ditemukan." };
  const { error } = await admin.auth.admin.updateUserById(id, { password: v.data });
  if (error) return { ok: false, error: "Gagal mengganti password." };
  await admin.from("kata_sandi").upsert({ id, email: p.email, kata_sandi: v.data, diperbarui_pada: new Date().toISOString() });
  return { ok: true };
}

/** Hapus akun permanen. Kegiatan yang pernah dicatatnya tetap ada (kolom pencatat dikosongkan). */
export async function hapusPengguna(id: string): Promise<Hasil> {
  const me = await butuhAdmin();
  if (!idValid(id)) return { ok: false, error: "ID tidak valid." };
  if (id === me.id) return { ok: false, error: "Tidak bisa menghapus akun sendiri." };
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  if (error) return { ok: false, error: "Gagal menghapus akun." };
  revalidatePath("/", "layout");
  return { ok: true };
}
