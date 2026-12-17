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
  peran: z.enum(["admin", "staf"]),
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

export async function ubahPengguna(id: string, x: { aktif?: boolean; peran?: "admin" | "staf" }) {
  const me = await butuhAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "ID tidak valid." };
  if (id === me.id) return { ok: false, error: "Tidak bisa mengubah akun sendiri." };
  const { error } = await createAdminClient().from("profil").update(x).eq("id", id);
  if (error) return { ok: false, error: "Gagal menyimpan." };
  revalidatePath("/pengguna");
  return { ok: true };
}
