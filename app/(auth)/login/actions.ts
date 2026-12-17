"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { SUPABASE_SIAP } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  email: z.string().max(254, "Email terlalu panjang.").pipe(z.email("Format email tidak valid.")),
  password: z.string().min(1, "Password wajib diisi.").max(72, "Password terlalu panjang."),
});

export type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const parsed = schema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, email };
  if (!SUPABASE_SIAP) return { error: "Supabase belum dikonfigurasi. Isi file .env.local terlebih dahulu.", email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: "Email atau password salah.", email };

  const { data: p } = await supabase.from("profil").select("aktif").eq("id", data.user.id).maybeSingle();
  if (!p || !p.aktif) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "Akun Anda non-aktif. Hubungi admin divisi.", email };
  }
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
