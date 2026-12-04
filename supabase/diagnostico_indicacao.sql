-- ============================================================
-- Ponto Cego — diagnóstico da indicação ("Lembrou de alguém?")
-- SOMENTE LEITURA: não altera nada. Supabase > SQL Editor > New query > colar > Run.
-- Troque o e-mail abaixo pelo e-mail que você tentou convidar.
-- ============================================================
with alvo as (
  select lower(trim('COLE-AQUI-O-EMAIL-CONVIDADO@exemplo.com')) as email
),
ref as (
  select r.*, to_jsonb(r) as j from newsletter_referrals r
)
select * from (
  -- 1) A migração 004 foi rodada?
  select 1 as ordem, '1. coluna opted_out_at (migração 004)' as verificacao,
         case when exists (select 1 from information_schema.columns
                           where table_name = 'newsletter_referrals' and column_name = 'opted_out_at')
              then 'OK' else 'FALTA: rode migration_004_referral_optout.sql' end as resultado

  union all
  -- 2) Existe edição enviada para ir no convite?
  select 2, '2. última edição com status sent',
         coalesce((select 'nº ' || number || ' | ' || subject from editions
                   where status = 'sent' order by sent_at desc nulls last limit 1),
                  'NENHUMA: sem edição enviada não há convite')

  union all
  -- 3) O e-mail convidado já está no cadastro?
  select 3, '3. convidado em subscribers',
         coalesce((select 'JÁ EXISTE com status ' || s.status from subscribers s, alvo a
                   where lower(s.email) = a.email limit 1),
                  'não está no cadastro (certo para convidar)')

  union all
  -- 4) Quantas linhas existem para esse e-mail?
  select 4, '4. indicações para esse e-mail',
         (select count(*)::text from ref r, alvo a where lower(r.friend_email) = a.email)

  union all
  -- 5) Total nas últimas 24 h
  select 5, '5. indicações gravadas nas últimas 24 h',
         (select count(*)::text from ref where created_at > now() - interval '24 hours')

  union all
  -- 6) As 10 tentativas mais recentes, com o motivo
  select 6,
         '6. ' || to_char(created_at at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI:SS') || ' -> ' || friend_email,
         'status=' || status
         || ' | enviado=' || coalesce(to_char(sent_at at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), 'não')
         || ' | erro=' || coalesce(error_message, '-')
         || ' | opt-out=' || coalesce(j ->> 'opted_out_at', '-')
  from (select * from ref order by created_at desc limit 10) ult
) rel
order by ordem, verificacao desc;
