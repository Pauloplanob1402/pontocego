-- ============================================================
-- Ponto Cego — cria o ÚNICO administrador por enquanto: Paulo Nascimento.
--
-- Passo 1: no Supabase, vá em Authentication > Users > Add user > Create new user.
--          Informe o e-mail e uma senha do Paulo, e marque "Auto Confirm User".
-- Passo 2: troque o e-mail abaixo pelo MESMO e-mail do passo 1 e rode este arquivo no SQL Editor.
--
-- Para dar acesso a outra pessoa no futuro, repita os dois passos com o e-mail e o nome dela.
-- ============================================================
insert into profiles (id, email, nome, role, status)
select id, email, 'Paulo Nascimento', 'admin', 'active'
from auth.users
where email = 'COLOQUE_AQUI_O_EMAIL_DO_PAULO'
on conflict (id) do update set role = 'admin', nome = 'Paulo Nascimento', status = 'active';
