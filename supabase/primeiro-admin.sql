-- ============================================================
-- Ponto Cego — cria o ÚNICO administrador por enquanto: Paulo Nascimento.
--
-- Passo 1: no Supabase, vá em Authentication > Users > Add user > Create new user.
--          Informe o e-mail e uma senha do Paulo, e marque "Auto Confirm User".
-- Passo 2: troque o e-mail abaixo pelo MESMO e-mail do passo 1 e rode este arquivo no SQL Editor.
--
-- Para dar acesso a outra pessoa no futuro, repita os dois passos com o e-mail e o nome dela.
-- ============================================================
insert into profiles (id, email, nome, role)
select id, email, 'Paulo Nascimento', 'admin'
from auth.users
where email = 'paulonascimento@feevale.br'
on conflict (id) do update set role = 'admin', nome = 'Paulo Nascimento';
