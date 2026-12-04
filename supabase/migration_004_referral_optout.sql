-- ============================================================
-- Ponto Cego — migração 004: opt-out de quem recebeu um convite por indicação
-- Rode UMA vez no SQL Editor do Supabase. Seguro rodar de novo (if not exists).
-- ============================================================
alter table newsletter_referrals add column if not exists opted_out_at timestamptz;
