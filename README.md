# Ponto Cego (www.ptcego.com.br)

Newsletter diária. Next.js (Pages Router) + Supabase (banco e login do admin) + Brevo (envio de e-mail) + Vercel (hospedagem e cron).
É a mesma engenharia da newsletter do Pavinatto, adaptada ao Ponto Cego: visual do site antigo, edição em 5 seções, newsletter gratuita.

## O que veio da newsletter do Pavinatto
Painel admin completo (login, esqueci a senha, administradores), editor de edições, prévia do e-mail, envio de teste, envio na hora e agendado,
cron com proteção contra envio em dobro, sincronização da lista do Brevo com o Supabase, histórico de envios, enquete de 1 clique no e-mail,
confirmação de e-mail (double opt-in), página pública de cada edição, arquivo, sitemap/robots, keep-alive do Supabase.

## O que ficou de fora (de propósito)
Mercado Pago, Pix, cupom, certificados, assinatura de presente, divisão de receita, área "minha conta" e lembretes de pagamento.
O Ponto Cego é gratuito. Se um dia virar pago, esses módulos estão no projeto do Pavinatto e podem ser trazidos.
Também saiu o teste A/B de assunto (o Brevo manda a campanha para a lista inteira, então dividir duplicaria o e-mail).

## Variáveis de ambiente
Veja `.env.example`. Todas vão na Vercel (Settings > Environment Variables). Nunca no GitHub.

## Passo a passo (nesta ordem)

### 1. GitHub
Crie um repositório (pode ser privado) e suba o CONTEÚDO desta pasta (não o zip), com `package.json` na raiz.
`git init && git add . && git commit -m "Ponto Cego" && git branch -M main && git remote add origin URL && git push -u origin main`

### 2. Supabase
1. Crie um projeto em supabase.com.
2. SQL Editor > New query: cole `supabase/schema.sql` e rode. Depois rode `supabase/seed.sql` (cria a edição piloto nº 001, já publicada).
3. Project Settings > API: copie a Project URL (`NEXT_PUBLIC_SUPABASE_URL`), a chave anon (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) e a service_role (`SUPABASE_SERVICE_ROLE_KEY`, nunca no navegador).
4. Authentication > URL Configuration: Site URL `https://www.ptcego.com.br`; Redirect URLs com e sem `www`.
5. Primeiro administrador (Paulo Nascimento): Authentication > Users > Add user, com e-mail e senha, marque "Auto confirm". Copie o UID e rode:
```sql
insert into profiles (id, email, nome, role)
values ('COLE-O-UID', 'email-do-paulo@exemplo.com', 'Paulo Nascimento', 'admin')
on conflict (id) do update set role = 'admin', nome = excluded.nome;
```
Depois, outros administradores podem ser adicionados pelo próprio painel (Administradores > Adicionar).

### 3. E-mails do domínio (ImprovMX), antes do Brevo
`oi@` e `edicao@ptcego.com.br` precisam chegar na sua caixa (o Brevo manda um e-mail de confirmação para o remetente). Crie os aliases e os 2 registros MX no DNS.

### 4. Brevo
1. Contatos > Listas: crie uma lista e anote o número (`BREVO_LIST_ID`).
2. SMTP e API > Chaves de API: gere uma (`BREVO_API_KEY`).
3. Remetentes e domínios: autentique `ptcego.com.br` (DKIM e DMARC; se houver SPF, deixe um único registro SPF no domínio) e cadastre o remetente `Ponto Cego <edicao@ptcego.com.br>`.
4. Os atributos de contato `FIRSTNAME` e `TOKEN` são criados sozinhos no primeiro envio. O `TOKEN` identifica o leitor nos links da enquete.
5. Webhook (para quem cancelar pelo rodapé do Brevo sair também do Supabase): Webhooks > Marketing > Add. URL:
`https://www.ptcego.com.br/api/brevo/webhook?secret=SEU_BREVO_WEBHOOK_SECRET` (invente um texto longo e use o mesmo em `BREVO_WEBHOOK_SECRET`). Marque unsubscribe, hard bounce e spam.
6. Plano gratuito: 300 e-mails por dia no total (campanhas + confirmações + testes). Confira antes de a lista crescer.

### 5. Vercel
1. Add New > Project > importe o repositório (detecta Next.js sozinho).
2. Cadastre todas as variáveis do `.env.example`. `CRON_SECRET` = texto aleatório longo. `APP_URL` e `NEXT_PUBLIC_APP_URL` = `https://www.ptcego.com.br`.
3. Settings > Domains: `www.ptcego.com.br` (principal) e `ptcego.com.br` redirecionando para o www. Use os registros DNS que a Vercel mostrar.
4. Redeploy depois de mudar variáveis.
5. Cron: `vercel.json` roda `/api/cron/editions` 1x por dia às 11:00 UTC (08:00 de Brasília), limite do plano Hobby. Edição agendada sai na primeira passada depois do horário escolhido. Para horário exato, use plano Pro e troque o `schedule`.

### 6. Manter o Supabase gratuito ativo
No GitHub, Settings > Secrets and variables > Actions: crie `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Na aba Actions, rode "Keep Supabase Alive" uma vez.

### 7. Testar
1. Abra `/admin/login` e entre.
2. Leitores > adicione seu próprio e-mail. Edições > abra a 001 > "Enviar teste".
3. No site, inscreva outro e-mail: deve chegar o e-mail de confirmação; clique e veja o leitor ficar "Ativo".
4. Na edição, "Enviar agora" e confira nos Envios e no painel de Campanhas do Brevo.
5. Confira no e-mail real: nome, links da enquete e "Cancelar inscrição".

## Rotina diária
Admin > Edições > Nova edição (já sugere o próximo número) > preencher as 5 seções > Pré-visualizar > Enviar teste > Agendar ou Enviar agora.
Enviar publica a edição no site junto (o e-mail tem o botão "Ler no site"). "Publicar no site (sem enviar)" também existe.

## Pontos para conferir (não consegui testar sem suas contas)
- Merge tags do Brevo no HTML: `{{ contact.TOKEN }}` e `{{ unsubscribe }}`. Confira num envio real.
- Nomes dos eventos do webhook do Brevo (o código aceita variações de unsubscribe, hard bounce, spam).
- Termos de uso e Política de Privacidade são um rascunho: peça revisão antes de divulgar.
- Links antigos `ptcego.com.br/#edicao-001` (e-mails já enviados) são redirecionados para `/edicoes/001` pelo navegador.
- Edições "pauta" de exemplo do site antigo não foram migradas (só a 001).

## Segurança
Chaves só nas variáveis da Vercel. O painel exige login e confere a função de administrador no banco a cada chamada. O cron só roda com `CRON_SECRET`.
