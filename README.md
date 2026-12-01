# Ponto Cego — ptcego.com.br

Newsletter diária. Next.js + Supabase (banco e login) + Brevo (envio) + Vercel (hospedagem).

## Subir no GitHub
Descompacte o zip, entre na pasta e rode `subir.bat` (add, commit, push). A Vercel publica sozinha.
Primeira vez: `git init`, `git remote add origin URL_DO_REPO`, `git branch -M main`, depois `subir.bat`.

## 1. Supabase
1. Crie um projeto novo em supabase.com.
2. SQL Editor > New query > cole **todo** o `supabase/schema.sql` > Run.
3. Authentication > Users > Add user: seu e-mail e uma senha (marque Auto Confirm).
4. No SQL Editor, rode o bloco "TORNAR ADMIN" do fim do schema (descomente e troque pelo seu e-mail).
5. Settings > API: copie a URL, a chave anon e a chave service_role.
6. Authentication > URL Configuration: Site URL = `https://ptcego.com.br`; em Redirect URLs inclua `https://ptcego.com.br/admin/redefinir-senha`.

## 2. Brevo
1. Contatos > Listas: crie a lista "Ponto Cego" e anote o ID.
2. SMTP e API > Chaves de API: gere uma chave.
3. Remetentes e domínios: autentique `ptcego.com.br` (DKIM/DMARC no DNS) e cadastre `edicao@ptcego.com.br`.

## 3. Vercel
1. Importe o repositório (Framework: Next.js).
2. Settings > Environment Variables: preencha todas de `.env.example` (nunca coloque os valores no GitHub).
3. Redeploy. Em Settings > Domains adicione `ptcego.com.br` e `www.ptcego.com.br`.

## 4. Testar
- `/` mostra o site; cadastre um e-mail no formulário: ele deve aparecer em /admin/assinantes e na lista do Brevo.
- `/admin/login` entra no painel. Em Newsletters, crie uma edição, use "Enviar teste" e confira o e-mail.

## Rotina diária
Newsletters > Nova: escreva, cole as fotos (elas vão para o Storage sozinhas), Visualizar, Enviar teste, Agendar.
O cron (vercel.json) roda todo dia às 11h UTC (8h em Brasília) e envia o que estiver agendado para já.

## Pastas
- `public/site`: site público (home, arquivo, sobre, assinar). Conteúdo em `public/site/js/data.js`.
- `pages/admin`: painel. `pages/api`: rotas do servidor. `lib/email`: Brevo. `lib/newsletter`: montagem do e-mail.
- `PROGRESSO.md`: estado do trabalho e próximos passos.
