-- RARE Academy – sayt redaktoru üçün əlavə quraşdırma (Supabase → SQL Editor-də BİR DƏFƏ işə salın).
-- Təkrar işə salmaq təhlükəsizdir. Mövcud cədvəllərə (registrations, profiles, admins...) toxunmur.

-- 1) "site" cədvəli (artıq varsa dəyişmir)
create table if not exists public.site (
  doc text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site enable row level security;

-- 2) Admin yoxlaması: CEO Gmail-i və ya "admins" cədvəlindəki istifadəçi
create or replace function public.rare_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(lower(auth.jwt() ->> 'email') = 'rareacademyy@gmail.com', false)
      or exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

-- 3) Hamı oxuya bilər; yalnız admin yaza bilər (redaktor "edits" və "programs" sənədlərini yazır)
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='site' and policyname='rare_site_read') then
    create policy rare_site_read on public.site for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='site' and policyname='rare_site_write') then
    create policy rare_site_write on public.site for all using (public.rare_is_admin()) with check (public.rare_is_admin());
  end if;
end $$;

-- 4) Şəkillər üçün ictimai qovluq (saytdakı şəkli dəyişəndə istifadə olunur)
insert into storage.buckets (id, name, public) values ('site-media', 'site-media', true) on conflict (id) do nothing;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='rare_media_read') then
    create policy rare_media_read on storage.objects for select using (bucket_id = 'site-media');
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='rare_media_write') then
    create policy rare_media_write on storage.objects for all
      using (bucket_id = 'site-media' and public.rare_is_admin())
      with check (bucket_id = 'site-media' and public.rare_is_admin());
  end if;
end $$;
