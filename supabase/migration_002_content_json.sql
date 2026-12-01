-- Entrega 3 (editor por seções): guarda os campos da edição para poder reabrir e editar.
-- Rode uma vez no SQL Editor do Supabase se você já tinha rodado o schema.sql da entrega 1 ou 2.
alter table newsletters add column if not exists content_json jsonb;
