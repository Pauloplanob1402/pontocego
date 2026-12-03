-- ============================================================
-- Ponto Cego — schema completo do Supabase (PostgreSQL)
-- Rode este arquivo inteiro UMA vez no SQL Editor (Dashboard > SQL Editor > New query).
-- Seguro rodar de novo: usa "if not exists" / "drop policy if exists".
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
-- profiles: quem entra no painel /admin (role = admin)
-- ------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  nome text,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

-- ------------------------------------------------------------
-- subscribers: leitores da newsletter
--   pending      = cadastrou, ainda não confirmou o e-mail (DOUBLE_OPTIN=true)
--   active       = recebe a edição
--   unsubscribed = saiu (link do e-mail, Sender ou admin)
--   bounced      = e-mail inválido / marcou spam (lido da Sender antes do envio)
-- token: identifica o leitor nos links do e-mail (confirmar, descadastrar, enquete)
-- ------------------------------------------------------------
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  nome text,
  status text not null default 'pending' check (status in ('pending','active','unsubscribed','bounced')),
  token uuid not null unique default gen_random_uuid(),
  source text,                       -- de onde veio (site, admin, importação)
  consent_at timestamptz,            -- LGPD: quando aceitou receber
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_subscribers_status on subscribers(status);
create index if not exists idx_subscribers_created_at on subscribers(created_at);
drop trigger if exists trg_subscribers_updated_at on subscribers;
create trigger trg_subscribers_updated_at before update on subscribers
  for each row execute function set_updated_at();

-- ------------------------------------------------------------
-- editions: cada edição diária
--   status: draft | scheduled | sending | sent | failed   (o ENVIO por e-mail)
--   published: aparece no site (/, /arquivo, /edicoes/NNN)  (independe do e-mail)
--   content: JSON com as 5 seções (espelho, angulo, radar, foraDeSerie, pausa)
-- ------------------------------------------------------------
create table if not exists editions (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,        -- "001", "002"...
  edition_date date not null,
  subject text not null,              -- assunto do e-mail
  preheader text,                     -- pré-cabeçalho do e-mail
  content jsonb not null,
  is_pilot boolean not null default false,
  published boolean not null default false,
  status text not null default 'draft' check (status in ('draft','scheduled','sending','sent','failed')),
  scheduled_at timestamptz,
  sending_started_at timestamptz,
  sent_at timestamptz,
  campaign_id text,                   -- id da campanha na Sender (grava na hora do envio)
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_editions_status on editions(status);
create index if not exists idx_editions_published on editions(published, edition_date desc);
create index if not exists idx_editions_scheduled_at on editions(scheduled_at);
drop trigger if exists trg_editions_updated_at on editions;
create trigger trg_editions_updated_at before update on editions
  for each row execute function set_updated_at();

-- ------------------------------------------------------------
-- edition_sends: histórico de envios (1 linha por disparo)
-- ------------------------------------------------------------
create table if not exists edition_sends (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid references editions(id) on delete cascade,
  status text not null check (status in ('sent','failed')),
  recipient_count int,
  campaign_id text,
  error_message text,
  created_at timestamptz not null default now()
);
create index if not exists idx_edition_sends_edition_id on edition_sends(edition_id);

-- ------------------------------------------------------------
-- edition_feedback: enquete de 1 clique no fim do e-mail
-- ------------------------------------------------------------
create table if not exists edition_feedback (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid references editions(id) on delete cascade,
  subscriber_id uuid references subscribers(id) on delete cascade,
  rating text not null check (rating in ('excelente','boa','pode_melhorar')),
  created_at timestamptz not null default now(),
  unique (edition_id, subscriber_id)
);
create index if not exists idx_edition_feedback_edition_id on edition_feedback(edition_id);

-- ------------------------------------------------------------
-- keep_alive: o GitHub consulta esta tabela a cada 3 dias para o plano gratuito não pausar
-- ------------------------------------------------------------
create table if not exists public.keep_alive (id int primary key, nota text);
insert into public.keep_alive (id, nota) values (1, 'ping') on conflict (id) do nothing;

-- ============================================================
-- ROW LEVEL SECURITY
-- O site grava/lê tudo pelo servidor (service role, que ignora RLS).
-- Estas regras só impedem que alguém use a chave pública (anon) para ler dados.
-- ============================================================
alter table profiles enable row level security;
alter table subscribers enable row level security;
alter table editions enable row level security;
alter table edition_sends enable row level security;
alter table edition_feedback enable row level security;
alter table public.keep_alive enable row level security;

create or replace function is_admin()
returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$ language sql stable security definer;

drop policy if exists "profiles_select_own_or_admin" on profiles;
create policy "profiles_select_own_or_admin" on profiles for select using (auth.uid() = id or is_admin());

drop policy if exists "subscribers_admin_only" on subscribers;
create policy "subscribers_admin_only" on subscribers for all using (is_admin()) with check (is_admin());

drop policy if exists "editions_admin_only" on editions;
create policy "editions_admin_only" on editions for all using (is_admin()) with check (is_admin());

drop policy if exists "edition_sends_admin_only" on edition_sends;
create policy "edition_sends_admin_only" on edition_sends for all using (is_admin()) with check (is_admin());

drop policy if exists "edition_feedback_admin_read" on edition_feedback;
create policy "edition_feedback_admin_read" on edition_feedback for select using (is_admin());

drop policy if exists "keep_alive: leitura publica" on public.keep_alive;
create policy "keep_alive: leitura publica" on public.keep_alive for select to anon, authenticated using (true);
grant select on public.keep_alive to anon, authenticated;
