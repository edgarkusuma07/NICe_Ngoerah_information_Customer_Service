// Tipe database ditulis tangan sesuai supabase/migrations.
// Setelah project ter-link, bisa diganti hasil:
//   npx supabase gen types typescript --linked --schema public > lib/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Peran = "admin" | "staf";
type Bidang = "hukum" | "humas";
type KategoriKegiatan = "rapat" | "hukum" | "kontrak" | "publikasi" | "pengaduan" | "acara" | "lainnya";

export type Database = {
  public: {
    Tables: {
      profil: {
        Row: { id: string; nama: string; email: string; peran: Peran; bidang: Bidang | null; aktif: boolean; created_at: string };
        Insert: { id: string; nama: string; email: string; peran?: Peran; bidang?: Bidang | null; aktif?: boolean; created_at?: string };
        Update: { id?: string; nama?: string; email?: string; peran?: Peran; bidang?: Bidang | null; aktif?: boolean; created_at?: string };
        Relationships: [];
      };
      kegiatan: {
        Row: {
          id: string; judul: string; tempat: string; tanggal: string; jam_mulai: string; jam_selesai: string;
          sampai_selesai: boolean; kategori: KategoriKegiatan; keterangan: string; catatan: string;
          selesai: boolean; selesai_pada: string | null; dibuat_oleh: string | null; diubah_oleh: string | null;
          created_at: string; updated_at: string;
        };
        Insert: {
          id?: string; judul: string; tempat: string; tanggal: string; jam_mulai: string; jam_selesai: string;
          sampai_selesai?: boolean; kategori?: KategoriKegiatan; keterangan?: string; catatan?: string;
          selesai?: boolean; selesai_pada?: string | null; dibuat_oleh?: string | null; diubah_oleh?: string | null;
          created_at?: string; updated_at?: string;
        };
        Update: {
          id?: string; judul?: string; tempat?: string; tanggal?: string; jam_mulai?: string; jam_selesai?: string;
          sampai_selesai?: boolean; kategori?: KategoriKegiatan; keterangan?: string; catatan?: string;
          selesai?: boolean; selesai_pada?: string | null; dibuat_oleh?: string | null; diubah_oleh?: string | null;
          created_at?: string; updated_at?: string;
        };
        Relationships: [];
      };
      kata_sandi: {
        Row: { id: string; email: string; kata_sandi: string; diperbarui_pada: string };
        Insert: { id: string; email: string; kata_sandi: string; diperbarui_pada?: string };
        Update: { id?: string; email?: string; kata_sandi?: string; diperbarui_pada?: string };
        Relationships: [];
      };
      pengaturan: {
        Row: { kunci: string; nilai: string; updated_at: string };
        Insert: { kunci: string; nilai: string; updated_at?: string };
        Update: { kunci?: string; nilai?: string; updated_at?: string };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_aktif: { Args: Record<string, never>; Returns: boolean };
      is_admin: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: { peran: Peran; bidang: Bidang; kategori_kegiatan: KategoriKegiatan };
    CompositeTypes: { [_ in never]: never };
  };
};
