-- NICe · Pencatatan kegiatan Divisi Hukum & Humas
-- Skema awal: profil pengguna, kegiatan, dan pengaturan.

-- ───────────── Grant dasar ─────────────
-- Project Supabase baru tidak memberi grant otomatis ke tabel baru.
grant usage on schema public to service_role, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- ───────────── Enum ─────────────
create type public.peran as enum ('admin', 'staf');
create type public.bidang as enum ('hukum', 'humas');
create type public.kategori_kegiatan as enum
  ('rapat', 'hukum', 'kontrak', 'publikasi', 'pengaduan', 'acara', 'lainnya');

-- ───────────── Profil pengguna ─────────────
create table public.profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 80),
  email text not null,
  peran public.peran not null default 'staf',
  bidang public.bidang,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

-- Helper untuk RLS (security definer supaya tidak rekursif ke RLS profil).
create function public.is_aktif() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profil where id = auth.uid() and aktif);
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profil where id = auth.uid() and aktif and peran = 'admin');
$$;

revoke execute on function public.is_aktif() from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_aktif() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

alter table public.profil enable row level security;
create policy "profil dibaca pengguna aktif" on public.profil
  for select to authenticated using (public.is_aktif());
-- Tambah/ubah profil hanya lewat server (service role) setelah cek admin.

-- ───────────── Kegiatan ─────────────
create table public.kegiatan (
  id uuid primary key default gen_random_uuid(),
  judul text not null check (char_length(judul) between 1 and 120),
  tempat text not null check (char_length(tempat) between 1 and 80),
  tanggal date not null,
  jam_mulai time not null,
  jam_selesai time not null,
  sampai_selesai boolean not null default false,
  kategori public.kategori_kegiatan not null default 'rapat',
  keterangan text not null default '' check (char_length(keterangan) <= 120),
  catatan text not null default '' check (char_length(catatan) <= 1000),
  selesai boolean not null default false,
  selesai_pada timestamptz,
  dibuat_oleh uuid default auth.uid() references public.profil (id) on delete set null,
  diubah_oleh uuid references public.profil (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kegiatan_jam_valid check (sampai_selesai or jam_selesai > jam_mulai)
);

create index kegiatan_tanggal_idx on public.kegiatan (tanggal, jam_mulai);

-- Cap waktu ubah, pengubah, dan waktu selesai diisi otomatis.
create function public.kegiatan_sebelum_simpan() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    new.diubah_oleh := auth.uid();
  end if;
  if new.selesai and (tg_op = 'INSERT' or not old.selesai) then
    new.selesai_pada := now();
  elsif not new.selesai then
    new.selesai_pada := null;
  end if;
  return new;
end;
$$;
revoke execute on function public.kegiatan_sebelum_simpan() from public, anon, authenticated;

create trigger kegiatan_sebelum_simpan
  before insert or update on public.kegiatan
  for each row execute function public.kegiatan_sebelum_simpan();

alter table public.kegiatan enable row level security;
create policy "kegiatan dibaca pengguna aktif" on public.kegiatan
  for select to authenticated using (public.is_aktif());
create policy "kegiatan ditambah pengguna aktif" on public.kegiatan
  for insert to authenticated with check (public.is_aktif());
create policy "kegiatan diubah pengguna aktif" on public.kegiatan
  for update to authenticated using (public.is_aktif()) with check (public.is_aktif());
create policy "kegiatan dihapus pengguna aktif" on public.kegiatan
  for delete to authenticated using (public.is_aktif());

-- ───────────── Pengaturan (mis. judul papan kegiatan) ─────────────
create table public.pengaturan (
  kunci text primary key,
  nilai text not null check (char_length(nilai) <= 200),
  updated_at timestamptz not null default now()
);
insert into public.pengaturan (kunci, nilai)
  values ('judul_papan', 'Jadwal Kegiatan Ka. Sub Bag Hukum');

alter table public.pengaturan enable row level security;
create policy "pengaturan dibaca pengguna aktif" on public.pengaturan
  for select to authenticated using (public.is_aktif());
create policy "pengaturan diubah pengguna aktif" on public.pengaturan
  for update to authenticated using (public.is_aktif()) with check (public.is_aktif());

-- ───────────── Grant tabel ─────────────
grant all on all tables in schema public to service_role;
grant select on public.profil to authenticated;
grant select, insert, update, delete on public.kegiatan to authenticated;
grant select, update on public.pengaturan to authenticated;
revoke all on public.profil, public.kegiatan, public.pengaturan from anon;
