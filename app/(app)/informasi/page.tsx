import type { Metadata } from "next";
import { bisaKelolaInfo, requireUser } from "@/lib/auth";
import { sekarangWita } from "@/lib/kegiatan";
import { createClient } from "@/lib/supabase/server";
import { BankInformasi } from "./bank-informasi";

export const metadata: Metadata = { title: "Bank Informasi" };

export default async function Page() {
  const user = await requireUser();
  const kelola = bisaKelolaInfo(user);
  const hari = sekarangWita().tanggal;
  const supabase = await createClient();
  const [kat, art, unit, umum, orang] = await Promise.all([
    supabase.from("info_kategori").select("id, nama, urutan").order("urutan").order("nama"),
    supabase.from("info_artikel").select("id, kategori_id, judul, jawaban, kata_kunci, sumber, perlu_cek, diubah_oleh, updated_at").order("judul"),
    supabase.from("info_unit").select("id, nama, lokasi, telepon, pic, jam_layanan, keterangan").order("nama"),
    supabase.from("info_pengumuman").select("id, isi, mulai, sampai, penting").gte("sampai", hari).order("penting", { ascending: false }).order("mulai"),
    supabase.from("profil").select("id, nama"),
  ]);
  const belumSiap = [kat, art, unit, umum].some((r) => r.error);
  const nama = new Map((orang.data ?? []).map((o) => [o.id, o.nama]));

  return (
    <BankInformasi
      belumSiap={belumSiap}
      kelola={kelola}
      hari={hari}
      kategori={kat.data ?? []}
      artikel={(art.data ?? []).map(({ diubah_oleh, ...a }) => ({ ...a, oleh: diubah_oleh ? (nama.get(diubah_oleh) ?? null) : null }))}
      unit={unit.data ?? []}
      // Operator hanya melihat yang sudah berlaku; pengelola juga melihat yang terjadwal.
      pengumuman={(umum.data ?? []).filter((p) => kelola || p.mulai <= hari)}
    />
  );
}
