-- NICe · Bank Informasi (meja layanan informasi pasien/pengunjung)
-- Menambah peran "operator", basis informasi tanya-jawab, direktori unit, dan pengumuman.
-- Isi informasi dikelola Humas (staf bidang humas) dan admin; operator hanya membaca.

-- ───────────── Peran operator ─────────────
alter type public.peran add value if not exists 'operator';

-- Pengguna internal Hukum & Humas (admin/staf). Operator tidak melihat data kegiatan.
create or replace function public.is_internal() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profil where id = auth.uid() and aktif and peran in ('admin', 'staf'));
$$;

-- Pengelola isi Bank Informasi: admin atau staf bidang Humas.
create or replace function public.is_pengelola_info() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profil where id = auth.uid() and aktif and (peran = 'admin' or bidang = 'humas'));
$$;

revoke execute on function public.is_internal() from public, anon;
revoke execute on function public.is_pengelola_info() from public, anon;
grant execute on function public.is_internal() to authenticated, service_role;
grant execute on function public.is_pengelola_info() to authenticated, service_role;

-- Kegiatan & pengaturan hanya untuk pengguna internal.
drop policy if exists "kegiatan dibaca pengguna aktif" on public.kegiatan;
drop policy if exists "kegiatan ditambah pengguna aktif" on public.kegiatan;
drop policy if exists "kegiatan diubah pengguna aktif" on public.kegiatan;
drop policy if exists "kegiatan dihapus pengguna aktif" on public.kegiatan;
create policy "kegiatan dibaca internal" on public.kegiatan for select to authenticated using (public.is_internal());
create policy "kegiatan ditambah internal" on public.kegiatan for insert to authenticated with check (public.is_internal());
create policy "kegiatan diubah internal" on public.kegiatan for update to authenticated using (public.is_internal()) with check (public.is_internal());
create policy "kegiatan dihapus internal" on public.kegiatan for delete to authenticated using (public.is_internal());

drop policy if exists "pengaturan dibaca pengguna aktif" on public.pengaturan;
drop policy if exists "pengaturan diubah pengguna aktif" on public.pengaturan;
create policy "pengaturan dibaca internal" on public.pengaturan for select to authenticated using (public.is_internal());
create policy "pengaturan diubah internal" on public.pengaturan for update to authenticated using (public.is_internal()) with check (public.is_internal());

-- ───────────── Kategori informasi ─────────────
create table public.info_kategori (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique check (char_length(nama) between 1 and 60),
  urutan int not null default 0,
  created_at timestamptz not null default now()
);

-- ───────────── Informasi (tanya-jawab) ─────────────
create table public.info_artikel (
  id uuid primary key default gen_random_uuid(),
  kategori_id uuid references public.info_kategori (id) on delete set null,
  judul text not null check (char_length(judul) between 1 and 160),
  jawaban text not null check (char_length(jawaban) between 1 and 4000),
  kata_kunci text not null default '' check (char_length(kata_kunci) <= 300),
  sumber text not null default '' check (char_length(sumber) <= 300),
  perlu_cek boolean not null default false,
  diubah_oleh uuid default auth.uid() references public.profil (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index info_artikel_kategori_idx on public.info_artikel (kategori_id);

-- ───────────── Direktori unit (untuk meneruskan pertanyaan) ─────────────
create table public.info_unit (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 1 and 100),
  lokasi text not null default '' check (char_length(lokasi) <= 150),
  telepon text not null default '' check (char_length(telepon) <= 100),
  pic text not null default '' check (char_length(pic) <= 100),
  jam_layanan text not null default '' check (char_length(jam_layanan) <= 150),
  keterangan text not null default '' check (char_length(keterangan) <= 500),
  diubah_oleh uuid default auth.uid() references public.profil (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ───────────── Pengumuman / info hari ini ─────────────
create table public.info_pengumuman (
  id uuid primary key default gen_random_uuid(),
  isi text not null check (char_length(isi) between 1 and 300),
  mulai date not null default ((now() at time zone 'Asia/Makassar')::date),
  sampai date not null default ((now() at time zone 'Asia/Makassar')::date),
  penting boolean not null default false,
  dibuat_oleh uuid default auth.uid() references public.profil (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint info_pengumuman_tanggal check (sampai >= mulai)
);

-- Cap waktu & pengubah diisi otomatis.
create function public.info_sebelum_simpan() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then new.diubah_oleh := auth.uid(); end if;
  return new;
end;
$$;
revoke execute on function public.info_sebelum_simpan() from public, anon, authenticated;
create trigger info_artikel_sebelum_simpan before insert or update on public.info_artikel
  for each row execute function public.info_sebelum_simpan();
create trigger info_unit_sebelum_simpan before insert or update on public.info_unit
  for each row execute function public.info_sebelum_simpan();

-- ───────────── RLS: semua pengguna aktif membaca, Humas/admin mengelola ─────────────
do $$
declare t text;
begin
  foreach t in array array['info_kategori', 'info_artikel', 'info_unit', 'info_pengumuman'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s dibaca pengguna aktif" on public.%I for select to authenticated using (public.is_aktif())', t, t);
    execute format('create policy "%s ditambah pengelola" on public.%I for insert to authenticated with check (public.is_pengelola_info())', t, t);
    execute format('create policy "%s diubah pengelola" on public.%I for update to authenticated using (public.is_pengelola_info()) with check (public.is_pengelola_info())', t, t);
    execute format('create policy "%s dihapus pengelola" on public.%I for delete to authenticated using (public.is_pengelola_info())', t, t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- ═════════════ Rekap harian layanan (dashboard operator) ═════════════
-- Satu rekap bersama per hari. Angka = jumlah entri (+1 / koreksi −1) dari operator & Humas.
-- Hanya angka agregat dan topik; tidak ada data pasien.

-- Petugas pengisi rekap: operator, admin, atau staf Humas.
-- (peran dibandingkan sebagai teks karena nilai enum 'operator' baru ditambahkan di migrasi ini.)
create or replace function public.is_petugas_rekap() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profil where id = auth.uid() and aktif
    and (peran::text in ('admin', 'operator') or bidang = 'humas'));
$$;
revoke execute on function public.is_petugas_rekap() from public, anon;
grant execute on function public.is_petugas_rekap() to authenticated, service_role;

create table public.rekap_kategori (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique check (char_length(nama) between 1 and 60),
  kelompok text not null default 'Lainnya' check (char_length(kelompok) between 1 and 40),
  urutan int not null default 0,
  pakai_topik boolean not null default false,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.rekap_kategori (nama, kelompok, urutan, pakai_topik) values
  ('Chat masuk', 'Layanan masuk', 1, true),
  ('Telepon masuk', 'Layanan masuk', 2, true),
  ('Pemberian informasi', 'Layanan masuk', 3, true),
  ('Pengaduan masyarakat', 'Pengaduan & PPID', 4, false),
  ('Layanan PPID', 'Pengaduan & PPID', 5, false),
  ('Pasien terlantar', 'Pengaduan & PPID', 6, false),
  ('Ceremonial MC', 'Kegiatan Humas', 7, false),
  ('Protokoler pejabat', 'Kegiatan Humas', 8, false),
  ('Kunjungan / Field trip', 'Kegiatan Humas', 9, false),
  ('Dokumentasi & publikasi', 'Kegiatan Humas', 10, false),
  ('Media massa relationship', 'Kegiatan Humas', 11, false);

create type public.status_rekap as enum ('draft', 'dikunci', 'terverifikasi');

create table public.rekap_harian (
  tanggal date primary key,
  status public.status_rekap not null default 'draft',
  catatan text not null default '' check (char_length(catatan) <= 500),
  dikunci_oleh uuid references public.profil (id) on delete set null,
  dikunci_pada timestamptz,
  diverifikasi_oleh uuid references public.profil (id) on delete set null,
  diverifikasi_pada timestamptz,
  created_at timestamptz not null default now()
);

create table public.rekap_entri (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null references public.rekap_harian (tanggal) on delete cascade,
  kategori_id uuid not null references public.rekap_kategori (id) on delete restrict,
  jumlah int not null check (jumlah <> 0 and jumlah between -500 and 500),
  topik_id uuid references public.info_kategori (id) on delete set null,
  dibuat_oleh uuid default auth.uid() references public.profil (id) on delete set null,
  created_at timestamptz not null default now()
);
create index rekap_entri_tanggal_idx on public.rekap_entri (tanggal, kategori_id);

-- Entri hanya boleh masuk ke rekap yang masih draft, dan angka tidak boleh minus.
create function public.rekap_entri_sebelum_simpan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare st public.status_rekap; total int;
begin
  insert into public.rekap_harian (tanggal) values (new.tanggal) on conflict (tanggal) do nothing;
  select status into st from public.rekap_harian where tanggal = new.tanggal for update;
  if st <> 'draft' then
    raise exception 'Rekap tanggal % sudah dikunci.', new.tanggal using errcode = 'P0001';
  end if;
  select coalesce(sum(jumlah), 0) into total from public.rekap_entri
    where tanggal = new.tanggal and kategori_id = new.kategori_id;
  if total + new.jumlah < 0 then
    raise exception 'Angka tidak boleh kurang dari nol.' using errcode = 'P0001';
  end if;
  if auth.uid() is not null then new.dibuat_oleh := auth.uid(); end if;
  return new;
end;
$$;
revoke execute on function public.rekap_entri_sebelum_simpan() from public, anon, authenticated;
create trigger rekap_entri_sebelum_simpan before insert on public.rekap_entri
  for each row execute function public.rekap_entri_sebelum_simpan();

alter table public.rekap_kategori enable row level security;
alter table public.rekap_harian enable row level security;
alter table public.rekap_entri enable row level security;

create policy "rekap_kategori dibaca pengguna aktif" on public.rekap_kategori for select to authenticated using (public.is_aktif());
create policy "rekap_kategori ditambah pengelola" on public.rekap_kategori for insert to authenticated with check (public.is_pengelola_info());
create policy "rekap_kategori diubah pengelola" on public.rekap_kategori for update to authenticated using (public.is_pengelola_info()) with check (public.is_pengelola_info());
create policy "rekap_kategori dihapus pengelola" on public.rekap_kategori for delete to authenticated using (public.is_pengelola_info());

-- Status rekap (kunci/verifikasi) diubah lewat server setelah cek peran.
create policy "rekap_harian dibaca pengguna aktif" on public.rekap_harian for select to authenticated using (public.is_aktif());

-- Entri: dibaca semua pengguna aktif, ditambah petugas rekap. Tidak bisa diubah/dihapus (koreksi = entri −1).
create policy "rekap_entri dibaca pengguna aktif" on public.rekap_entri for select to authenticated using (public.is_aktif());
create policy "rekap_entri ditambah petugas" on public.rekap_entri for insert to authenticated with check (public.is_petugas_rekap());

grant select, insert, update, delete on public.rekap_kategori to authenticated;
grant select on public.rekap_harian to authenticated;
grant select, insert on public.rekap_entri to authenticated;
grant all on public.rekap_kategori, public.rekap_harian, public.rekap_entri to service_role;
revoke all on public.rekap_kategori, public.rekap_harian, public.rekap_entri from anon;
