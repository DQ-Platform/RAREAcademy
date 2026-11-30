-- =====================================================================
-- RARE Academy – çatbot (sual-cavab) sistemi.  Supabase → SQL Editor-də BİR DƏFƏ işə salın.
-- Təkrar işə salmaq təhlükəsizdir (idempotent).
--
-- Admin: admins cədvəlindəki istifadəçilər + CEO e-poçtu. CEO e-poçtunu dəyişsəniz, aşağıdakı
-- chat_is_admin() funksiyasında da dəyişin.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Cədvəllər ----------
create table if not exists public.chat_threads (
  id              uuid primary key default gen_random_uuid(),
  token           uuid not null unique,                 -- ziyarətçinin gizli açarı (brauzerdə saxlanılır)
  contact         text,                                 -- istəyə bağlı: telefon / e-poçt
  notify          boolean not null default false,       -- "cavab veriləndə xəbərdar et" seçimi
  status          text not null default 'open' check (status in ('open','closed')),
  unread_admin    int  not null default 0,
  last_text       text,
  last_message_at timestamptz not null default now(),
  page            text,
  created_at      timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id         bigint generated always as identity primary key,
  thread_id  uuid not null references public.chat_threads(id) on delete cascade,
  sender     text not null check (sender in ('visitor','admin','bot')),
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_thread_idx on public.chat_messages (thread_id, id);

-- Admin "aktiv" vəziyyəti (tək sətir). Admin paneli açıq olanda hər ~25 san yenilənir.
create table if not exists public.chat_presence (
  id      int primary key default 1 check (id = 1),
  online  boolean not null default false,
  seen_at timestamptz not null default now()
);
insert into public.chat_presence (id, online) values (1, false) on conflict (id) do nothing;

-- Brauzer bildirişləri (Web Push) abunəlikləri – yalnız sayt bağlı olanda da bildiriş üçün (istəyə bağlı)
create table if not exists public.chat_push_subs (
  endpoint   text primary key,
  p256dh     text not null,
  auth       text not null,
  thread_id  uuid references public.chat_threads(id) on delete cascade,   -- ziyarətçi abunəliyi
  admin_id   uuid,                                                        -- admin abunəliyi
  created_at timestamptz not null default now()
);

alter table public.chat_threads   enable row level security;
alter table public.chat_messages  enable row level security;
alter table public.chat_presence  enable row level security;
alter table public.chat_push_subs enable row level security;

-- ---------- Admin yoxlaması ----------
create or replace function public.chat_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
      or lower(coalesce(auth.jwt() ->> 'email', '')) = 'rareacademyy@gmail.com'
$$;
revoke all on function public.chat_is_admin() from public;
grant execute on function public.chat_is_admin() to anon, authenticated;

-- ---------- Admin siyasətləri (ziyarətçi cədvəllərə birbaşa toxuna bilmir, yalnız RPC ilə) ----------
drop policy if exists chat_threads_admin   on public.chat_threads;
drop policy if exists chat_messages_admin  on public.chat_messages;
drop policy if exists chat_presence_admin  on public.chat_presence;
drop policy if exists chat_push_admin_sel  on public.chat_push_subs;
drop policy if exists chat_push_admin_ins  on public.chat_push_subs;
drop policy if exists chat_push_admin_del  on public.chat_push_subs;

create policy chat_threads_admin  on public.chat_threads  for all to authenticated using (public.chat_is_admin()) with check (public.chat_is_admin());
create policy chat_messages_admin on public.chat_messages for all to authenticated using (public.chat_is_admin()) with check (public.chat_is_admin());
create policy chat_presence_admin on public.chat_presence for all to authenticated using (public.chat_is_admin()) with check (public.chat_is_admin());
create policy chat_push_admin_sel on public.chat_push_subs for select to authenticated using (public.chat_is_admin());
create policy chat_push_admin_ins on public.chat_push_subs for insert to authenticated with check (public.chat_is_admin() and admin_id = auth.uid());
create policy chat_push_admin_del on public.chat_push_subs for delete to authenticated using (public.chat_is_admin());

-- ---------- Mesaj yazılanda: sayğacları yenilə + ziyarətçiyə canlı siqnal ----------
create or replace function public.chat_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare tk uuid;
begin
  update public.chat_threads t set
    last_text       = left(new.body, 140),
    last_message_at = new.created_at,
    status          = case when new.sender = 'visitor' then 'open' else t.status end,
    unread_admin    = case when new.sender = 'visitor' then t.unread_admin + 1
                           when new.sender = 'admin'   then 0
                           else t.unread_admin end
  where t.id = new.thread_id
  returning t.token into tk;

  if new.sender = 'admin' and tk is not null then
    begin   -- Realtime Broadcast: ziyarətçi anında görsün (alınmasa, ziyarətçi hər 20 san yoxlayır)
      perform realtime.send(jsonb_build_object('id', new.id), 'msg', 'chat-' || tk::text, false);
    exception when others then null;
    end;
  end if;
  return new;
end $$;

drop trigger if exists chat_after_insert on public.chat_messages;
create trigger chat_after_insert after insert on public.chat_messages
  for each row execute function public.chat_after_insert();

-- ---------- Ziyarətçi funksiyaları (RPC) ----------
create or replace function public.chat_status() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select online and seen_at > now() - interval '75 seconds' from public.chat_presence where id = 1), false)
$$;

create or replace function public.chat_send(p_token uuid, p_body text, p_contact text default null,
                                            p_notify boolean default null, p_page text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; v_body text := btrim(coalesce(p_body, '')); v_online boolean := public.chat_status(); n_min int; n_day int;
begin
  if p_token is null then raise exception 'token_required'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then raise exception 'bad_length'; end if;

  select t.id into tid from public.chat_threads t where t.token = p_token;
  if tid is null then
    if (select count(*) from public.chat_threads x where x.created_at > now() - interval '1 minute') > 30 then raise exception 'rate_limited'; end if;
    insert into public.chat_threads (token, page) values (p_token, left(p_page, 200)) returning id into tid;
  end if;

  select count(*) filter (where m.created_at > now() - interval '1 minute'),
         count(*) filter (where m.created_at > now() - interval '1 day')
    into n_min, n_day from public.chat_messages m where m.thread_id = tid and m.sender = 'visitor';
  if n_min >= 6 or n_day >= 80 then raise exception 'rate_limited'; end if;

  update public.chat_threads t set
    contact = coalesce(nullif(left(btrim(coalesce(p_contact, '')), 120), ''), t.contact),
    notify  = coalesce(p_notify, t.notify)
  where t.id = tid;

  insert into public.chat_messages (thread_id, sender, body) values (tid, 'visitor', v_body);

  if not v_online then   -- admin aktiv deyil: avtomatik cavab (söhbətin əvvəlində və ya 30 dəq fasilədən sonra)
    if not exists (select 1 from public.chat_messages m where m.thread_id = tid and m.sender in ('bot','admin') and m.created_at > now() - interval '30 minutes') then
      insert into public.chat_messages (thread_id, sender, body)
      values (tid, 'bot', 'Sorğunuz və sualınız qəbul edildi. Sizə geri dönüş ediləcək.');
    end if;
  end if;
  return jsonb_build_object('online', v_online);
end $$;

create or replace function public.chat_fetch(p_token uuid, p_after bigint default 0)
returns table (id bigint, sender text, body text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, m.sender, m.body, m.created_at
  from public.chat_messages m join public.chat_threads t on t.id = m.thread_id
  where t.token = p_token and m.id > coalesce(p_after, 0)
  order by m.id limit 200
$$;

create or replace function public.chat_set_prefs(p_token uuid, p_contact text default null, p_notify boolean default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.chat_threads t set
    contact = coalesce(nullif(left(btrim(coalesce(p_contact, '')), 120), ''), t.contact),
    notify  = coalesce(p_notify, t.notify)
  where t.token = p_token;
end $$;

create or replace function public.chat_save_push(p_token uuid, p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  select id into tid from public.chat_threads where token = p_token;
  if tid is null then raise exception 'no_thread'; end if;
  insert into public.chat_push_subs (endpoint, p256dh, auth, thread_id) values (p_endpoint, p_p256dh, p_auth, tid)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, thread_id = excluded.thread_id, admin_id = null;
  update public.chat_threads set notify = true where id = tid;
end $$;

revoke all on function public.chat_status(), public.chat_send(uuid,text,text,boolean,text), public.chat_fetch(uuid,bigint),
  public.chat_set_prefs(uuid,text,boolean), public.chat_save_push(uuid,text,text,text) from public;
grant execute on function public.chat_status(), public.chat_send(uuid,text,text,boolean,text), public.chat_fetch(uuid,bigint),
  public.chat_set_prefs(uuid,text,boolean), public.chat_save_push(uuid,text,text,text) to anon, authenticated;

-- ---------- Realtime (admin panelinə yeni mesajlar anında gəlsin) ----------
do $$ begin
  begin alter publication supabase_realtime add table public.chat_messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.chat_threads;  exception when duplicate_object then null; end;
end $$;
