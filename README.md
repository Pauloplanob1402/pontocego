# Ponto Cego — site + admin + envio diário (Next.js, Supabase, Brevo, Vercel)

Newsletter diária gratuita. Engenharia derivada do projeto Sem Mimimi, sem pagamentos, Pix, cupons, certificados, receitas ou depoimentos. Único administrador por enquanto: **Paulo Nascimento**.

## O que tem
- Site público: home, /edicoes (arquivo), /edicoes/[id], /sobre, termos, privacidade, sitemap, robots.
- Cadastro gratuito (`/api/subscribe`): grava no Supabase, entra na lista do Brevo, recebe e-mail de boas-vindas. Campo-isca anti-robô.
- Descadastro em 1 clique (`/api/unsubscribe`) e enquete de 1 clique no fim de cada edição.
- Admin (`/admin`): login, painel, assinantes, editor de edições (imagens, áudio, prévia, teste, agendamento, envio), envios, administradores, recuperação de senha.
- Envio pelo Brevo (campanha para a lista, sincronizada com o Supabase antes de cada envio), cron diário `0 11 * * *` (08:00 de Brasília), recuperação de envios travados.

## Colocar no ar (ordem)
1. **GitHub**: crie um repositório e suba esta pasta (sem `node_modules` e sem `.env`).
2. **Supabase**: crie o projeto. SQL Editor: rode `supabase/schema.sql`. Authentication > Users > Add user (e-mail e senha do Paulo, "Auto Confirm User"). Depois edite o e-mail em `supabase/primeiro-admin.sql` e rode.
3. **ImprovMX** (antes do Brevo): alias `oi@` e `edicao@` encaminhando para o seu e-mail; MX `mx1.improvmx.com` e `mx2.improvmx.com` no DNS.
4. **Brevo**: crie a lista (anote o número), a chave de API, autentique o domínio ptcego.com.br (código, DKIM, DMARC) e cadastre o remetente `edicao@ptcego.com.br`.
5. **Vercel**: importe o repositório e cadastre as variáveis de `.env.example`. Domínio: www.ptcego.com.br. Depois do primeiro deploy, confira em Settings > Cron Jobs.
6. **GitHub Actions** (opcional, plano grátis do Supabase): secrets `SUPABASE_URL` e `SUPABASE_ANON_KEY` para o `keep-supabase-alive`.
7. Entre em `/admin/login`, crie a primeira edição em Edições, mande um teste para você e agende.

## Observações
- Brevo não faz teste A/B de assunto neste modelo: deixe "Assunto B" vazio.
- O plano Hobby da Vercel só permite cron diário; por isso o horário fixo.
- Nunca coloque a `SUPABASE_SERVICE_ROLE_KEY` nem a chave do Brevo no código ou no GitHub.
