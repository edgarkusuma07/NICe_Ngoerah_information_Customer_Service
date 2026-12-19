// Tipe database ditulis tangan sesuai supabase/migrations.
// Setelah project ter-link, bisa diganti hasil:
//   npx supabase gen types typescript --linked --schema public > lib/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Peran = "admin" | "staf" | "operator";
type Bidang = "hukum" | "humas";
type StatusRekap = "draft" | "dikunci" | "terverifikasi";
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
      info_kategori: {
        Row: { id: string; nama: string; urutan: number; created_at: string };
        Insert: { id?: string; nama: string; urutan?: number; created_at?: string };
        Update: { id?: string; nama?: string; urutan?: number; created_at?: string };
        Relationships: [];
      };
      info_artikel: {
        Row: {
          id: string; kategori_id: string | null; judul: string; jawaban: string; kata_kunci: string; sumber: string;
          perlu_cek: boolean; diubah_oleh: string | null; created_at: string; updated_at: string;
        };
        Insert: {
          id?: string; kategori_id?: string | null; judul: string; jawaban: string; kata_kunci?: string; sumber?: string;
          perlu_cek?: boolean; diubah_oleh?: string | null; created_at?: string; updated_at?: string;
        };
        Update: {
          id?: string; kategori_id?: string | null; judul?: string; jawaban?: string; kata_kunci?: string; sumber?: string;
          perlu_cek?: boolean; diubah_oleh?: string | null; created_at?: string; updated_at?: string;
        };
        Relationships: [];
      };
      info_unit: {
        Row: { id: string; nama: string; lokasi: string; telepon: string; pic: string; jam_layanan: string; keterangan: string; diubah_oleh: string | null; updated_at: string };
        Insert: { id?: string; nama: string; lokasi?: string; telepon?: string; pic?: string; jam_layanan?: string; keterangan?: string; diubah_oleh?: string | null; updated_at?: string };
        Update: { id?: string; nama?: string; lokasi?: string; telepon?: string; pic?: string; jam_layanan?: string; keterangan?: string; diubah_oleh?: string | null; updated_at?: string };
        Relationships: [];
      };
      info_pengumuman: {
        Row: { id: string; isi: string; mulai: string; sampai: string; penting: boolean; dibuat_oleh: string | null; created_at: string };
        Insert: { id?: string; isi: string; mulai?: string; sampai?: string; penting?: boolean; dibuat_oleh?: string | null; created_at?: string };
        Update: { id?: string; isi?: string; mulai?: string; sampai?: string; penting?: boolean; dibuat_oleh?: string | null; created_at?: string };
        Relationships: [];
      };
      rekap_kategori: {
        Row: { id: string; nama: string; kelompok: string; urutan: number; pakai_topik: boolean; aktif: boolean; created_at: string };
        Insert: { id?: string; nama: string; kelompok?: string; urutan?: number; pakai_topik?: boolean; aktif?: boolean; created_at?: string };
        Update: { id?: string; nama?: string; kelompok?: string; urutan?: number; pakai_topik?: boolean; aktif?: boolean; created_at?: string };
        Relationships: [];
      };
      rekap_harian: {
        Row: {
          tanggal: string; status: StatusRekap; catatan: string; dikunci_oleh: string | null; dikunci_pada: string | null;
          diverifikasi_oleh: string | null; diverifikasi_pada: string | null; created_at: string;
        };
        Insert: {
          tanggal: string; status?: StatusRekap; catatan?: string; dikunci_oleh?: string | null; dikunci_pada?: string | null;
          diverifikasi_oleh?: string | null; diverifikasi_pada?: string | null; created_at?: string;
        };
        Update: {
          tanggal?: string; status?: StatusRekap; catatan?: string; dikunci_oleh?: string | null; dikunci_pada?: string | null;
          diverifikasi_oleh?: string | null; diverifikasi_pada?: string | null; created_at?: string;
        };
        Relationships: [];
      };
      rekap_entri: {
        Row: { id: string; tanggal: string; kategori_id: string; jumlah: number; topik_id: string | null; dibuat_oleh: string | null; created_at: string };
        Insert: { id?: string; tanggal: string; kategori_id: string; jumlah: number; topik_id?: string | null; dibuat_oleh?: string | null; created_at?: string };
        Update: { id?: string; tanggal?: string; kategori_id?: string; jumlah?: number; topik_id?: string | null; dibuat_oleh?: string | null; created_at?: string };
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
      is_internal: { Args: Record<string, never>; Returns: boolean };
      is_pengelola_info: { Args: Record<string, never>; Returns: boolean };
      is_petugas_rekap: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: { peran: Peran; bidang: Bidang; kategori_kegiatan: KategoriKegiatan; status_rekap: StatusRekap };
    CompositeTypes: { [_ in never]: never };
  };
};
