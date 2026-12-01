-- ============================================================
-- Ponto Cego — schema do Supabase (PostgreSQL)
-- Rode este arquivo INTEIRO uma única vez no SQL Editor do Supabase
-- (Dashboard > SQL Editor > New query) em um projeto novo.
-- Depois crie o seu usuário em Authentication > Users e rode o
-- bloco "TORNAR ADMIN" no fim do arquivo.
-- ============================================================

create extension if not exists "pgcrypto";

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ------------------------------------------------------------
-- profiles: quem entra no painel (admin)
-- ------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  nome text,
  telefone text,
  role text not null default 'subscriber' check (role in ('admin', 'subscriber')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  accepted_terms_at timestamptz,
  accepted_privacy_at timestamptz,
  newsletter_opt_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_profiles_email on profiles(email);
drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

-- ------------------------------------------------------------
-- newsletter_subscribers: leitores do Ponto Cego
-- ------------------------------------------------------------
create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  email text not null unique,
  nome text,
  status text not null default 'active' check (status in ('active','inactive','pending','unsubscribed')),
  receive_newsletter boolean not null default true,
  source text default 'site',
  preferred_day text check (preferred_day in ('segunda','terça','quarta','quinta','sexta','sábado','domingo')),
  preferred_time time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_newsletter_subscribers_email on newsletter_subscribers(email);
create index if not exists idx_newsletter_subscribers_status on newsletter_subscribers(status);
create index if not exists idx_newsletter_subscribers_created_at on newsletter_subscribers(created_at);
drop trigger if exists trg_newsletter_subscribers_updated_at on newsletter_subscribers;
create trigger trg_newsletter_subscribers_updated_at before update on newsletter_subscribers
  for each row execute function set_updated_at();

-- ------------------------------------------------------------
-- newsletters: as edições
-- ------------------------------------------------------------
create table if not exists newsletters (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  preheader text,
  content_html text not null,
  content_text text,
  hero_image_url text,
  why_it_matters text,
  subject_b text,
  audio_url text,
  content_json jsonb,
  status text not null default 'draft' check (status in ('draft','scheduled','sending','sent','failed')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  sending_started_at timestamptz,
  campaign_a_id text,
  campaign_b_id text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_newsletters_status on newsletters(status);
create index if not exists idx_newsletters_scheduled_at on newsletters(scheduled_at);
create index if not exists idx_newsletters_created_at on newsletters(created_at);
create index if not exists idx_newsletters_sending_started_at on newsletters(sending_started_at) where status = 'sending';
drop trigger if exists trg_newsletters_updated_at on newsletters;
create trigger trg_newsletters_updated_at before update on newsletters
  for each row execute function set_updated_at();

-- ------------------------------------------------------------
-- newsletter_sends: registro de cada envio
-- ------------------------------------------------------------
create table if not exists newsletter_sends (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid references newsletters(id) on delete cascade,
  subscriber_id uuid references newsletter_subscribers(id) on delete set null,
  email text,
  sender_message_id text,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  subject_variant text default 'A' check (subject_variant in ('A','B')),
  sent_at timestamptz,
  error_message text,
  created_at timestamptz not null default now()
);
create index if not exists idx_newsletter_sends_newsletter_id on newsletter_sends(newsletter_id);
create index if not exists idx_newsletter_sends_status on newsletter_sends(status);

-- ------------------------------------------------------------
-- newsletter_feedback: enquete no fim da edição
-- ------------------------------------------------------------
create table if not exists newsletter_feedback (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid references newsletters(id) on delete cascade,
  subscriber_id uuid references newsletter_subscribers(id) on delete cascade,
  rating text not null check (rating in ('excelente','boa','pode_melhorar')),
  created_at timestamptz not null default now(),
  unique (newsletter_id, subscriber_id)
);
create index if not exists idx_newsletter_feedback_newsletter_id on newsletter_feedback(newsletter_id);

-- ============================================================
-- SEGURANÇA (Row Level Security)
-- ============================================================
alter table profiles enable row level security;
alter table newsletter_subscribers enable row level security;
alter table newsletters enable row level security;
alter table newsletter_sends enable row level security;
alter table newsletter_feedback enable row level security;

create or replace function is_admin()
returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$ language sql stable security definer;

drop policy if exists "profiles_select_own_or_admin" on profiles;
create policy "profiles_select_own_or_admin" on profiles for select using (auth.uid() = id or is_admin());
drop policy if exists "profiles_update_own_or_admin" on profiles;
create policy "profiles_update_own_or_admin" on profiles for update using (auth.uid() = id or is_admin());

drop policy if exists "newsletter_subscribers_admin_all" on newsletter_subscribers;
create policy "newsletter_subscribers_admin_all" on newsletter_subscribers for all using (is_admin()) with check (is_admin());

drop policy if exists "newsletters_admin_only" on newsletters;
create policy "newsletters_admin_only" on newsletters for all using (is_admin()) with check (is_admin());

drop policy if exists "newsletter_sends_admin_only" on newsletter_sends;
create policy "newsletter_sends_admin_only" on newsletter_sends for all using (is_admin()) with check (is_admin());

drop policy if exists "newsletter_feedback_admin_read" on newsletter_feedback;
create policy "newsletter_feedback_admin_read" on newsletter_feedback for select using (is_admin());

-- ============================================================
-- STORAGE — imagens e áudio das edições
-- ============================================================
insert into storage.buckets (id, name, public)
values ('newsletter-media', 'newsletter-media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('newsletter-audio', 'newsletter-audio', true, 52428800, array['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/wav','audio/ogg'])
on conflict (id) do nothing;

drop policy if exists "newsletter_media_public_read" on storage.objects;
create policy "newsletter_media_public_read" on storage.objects for select using (bucket_id = 'newsletter-media');
drop policy if exists "newsletter_media_admin_write" on storage.objects;
create policy "newsletter_media_admin_write" on storage.objects for insert with check (bucket_id = 'newsletter-media' and is_admin());
drop policy if exists "newsletter_media_admin_update" on storage.objects;
create policy "newsletter_media_admin_update" on storage.objects for update using (bucket_id = 'newsletter-media' and is_admin());
drop policy if exists "newsletter_media_admin_delete" on storage.objects;
create policy "newsletter_media_admin_delete" on storage.objects for delete using (bucket_id = 'newsletter-media' and is_admin());

drop policy if exists "newsletter_audio_public_read" on storage.objects;
create policy "newsletter_audio_public_read" on storage.objects for select using (bucket_id = 'newsletter-audio');
drop policy if exists "newsletter_audio_admin_write" on storage.objects;
create policy "newsletter_audio_admin_write" on storage.objects for insert with check (bucket_id = 'newsletter-audio' and is_admin());
drop policy if exists "newsletter_audio_admin_update" on storage.objects;
create policy "newsletter_audio_admin_update" on storage.objects for update using (bucket_id = 'newsletter-audio' and is_admin());
drop policy if exists "newsletter_audio_admin_delete" on storage.objects;
create policy "newsletter_audio_admin_delete" on storage.objects for delete using (bucket_id = 'newsletter-audio' and is_admin());

-- ============================================================
-- TORNAR ADMIN
-- 1) Crie o usuário em Authentication > Users > Add user (e-mail + senha, marque "Auto Confirm").
-- 2) Troque o e-mail abaixo pelo SEU e rode só este bloco.
-- ============================================================
-- insert into profiles (id, email, nome, role)
-- select id, email, 'Paulo Nascimento', 'admin' from auth.users where email = 'SEU_EMAIL_AQUI'
-- on conflict (id) do update set role = 'admin', nome = 'Paulo Nascimento';
