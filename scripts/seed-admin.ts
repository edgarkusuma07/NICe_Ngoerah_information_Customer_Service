// Membuat akun admin pertama. Pemakaian: npm run seed:admin
import { adminClient } from "./client";

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;
const nama = process.env.SEED_ADMIN_NAMA?.trim() || "Admin Hukum & Humas";
if (!email || !password) throw new Error("Isi SEED_ADMIN_EMAIL dan SEED_ADMIN_PASSWORD di .env.local");

const sb = adminClient();
const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
let id = data.user?.id;
if (error) {
  // Sudah ada: cari id-nya.
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 });
  id = list?.users.find((u) => u.email === email)?.id;
  if (!id) throw error;
}
const { error: e2 } = await sb.from("profil").upsert({ id: id!, email, nama, peran: "admin", aktif: true });
if (e2) throw e2;
const { error: e3 } = await sb.from("kata_sandi").upsert({ id: id!, email, kata_sandi: password, diperbarui_pada: new Date().toISOString() });
if (e3) throw e3;
console.log(`Admin siap: ${email}`);
