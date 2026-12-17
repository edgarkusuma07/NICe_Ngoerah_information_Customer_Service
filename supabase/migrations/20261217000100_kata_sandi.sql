-- Catatan password akun, hanya untuk dilihat dari dashboard Supabase (Table Editor).
-- RLS aktif TANPA policy dan semua hak anon/authenticated dicabut:
-- aplikasi web (staf maupun admin yang login) tidak bisa membaca tabel ini.
-- Hanya service role (server) yang menulis, dan dashboard Supabase yang menampilkan.
-- Catatan: isinya password yang diketik saat akun dibuat. Bila password diganti
-- lewat dashboard Supabase, catatan ini tidak ikut berubah.

create table if not exists public.kata_sandi (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  kata_sandi text not null,
  diperbarui_pada timestamptz not null default now()
);

comment on table public.kata_sandi is 'Catatan password akun NICe. Tidak dapat diakses dari aplikasi web; hanya dari dashboard Supabase.';

alter table public.kata_sandi enable row level security;

revoke all on table public.kata_sandi from anon, authenticated;
grant all on table public.kata_sandi to service_role;
