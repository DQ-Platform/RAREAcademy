-- RARE Academy – qeydiyyatda mobil nömrə (admin paneldə "Telefon" sütunu). Supabase → SQL Editor-də BİR DƏFƏ işə salın.
alter table public.registrations add column if not exists phone text;
alter table public.profiles      add column if not exists phone text;
