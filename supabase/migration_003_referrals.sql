-- ============================================================
-- Ponto Cego — migração 003: indicações (edição de cortesia enviada por um leitor)
-- Rode UMA vez no SQL Editor do Supabase. Seguro rodar de novo (if not exists).
-- Não altera nenhuma tabela existente: só cria uma tabela nova.
-- ============================================================

create table if not exists newsletter_referrals (
  id uuid primary key default gen_random_uuid(),
  -- Quem indicou (leitor ativo). Nome/e-mail ficam "congelados" aqui para o histórico não se perder.
  referrer_subscriber_id uuid references subscribers(id) on delete set null,
  referrer_nome text,
  referrer_email text not null,
  -- Quem foi indicado.
  friend_nome text not null,
  friend_email text not null,
  -- Qual edição foi enviada de cortesia.
  edition_id uuid references editions(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','sent','failed','converted')),
  error_message text,
  sent_at timestamptz,
  -- Preenchido quando o indicado confirma a inscrição.
  converted_at timestamptz,
  -- IP de quem preencheu o formulário (só para barrar abuso; não aparece no painel).
  created_ip text,
  created_at timestamptz not null default now()
);

-- Cada pessoa indicada recebe a cortesia UMA vez só (ninguém consegue mandar outra depois).
-- Envios que falharam não contam, para o leitor poder tentar de novo.
create unique index if not exists uq_referrals_friend_email on newsletter_referrals(lower(friend_email)) where status <> 'failed';
create index if not exists idx_referrals_referrer on newsletter_referrals(referrer_subscriber_id);
create index if not exists idx_referrals_status on newsletter_referrals(status);
create index if not exists idx_referrals_created_at on newsletter_referrals(created_at);
create index if not exists idx_referrals_ip_created on newsletter_referrals(created_ip, created_at);

-- Só o servidor (service role) lê e grava; nada fica exposto ao navegador.
alter table newsletter_referrals enable row level security;
