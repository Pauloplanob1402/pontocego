# Ponto Cego (www.ptcego.com.br)

Newsletter diária. Next.js (Pages Router) + Supabase (banco e login do admin) + Sender (envio de e-mail) + Vercel (hospedagem e cron).
É a mesma engenharia da newsletter do Pavinatto, adaptada ao Ponto Cego: visual do site antigo, edição em 5 seções, newsletter gratuita.

## O que veio da newsletter do Pavinatto
Painel admin completo (login, esqueci a senha, administradores), editor de edições, prévia do e-mail, envio de teste, envio na hora e agendado,
cron com proteção contra envio em dobro, sincronização do grupo da Sender com o Supabase, histórico de envios, enquete de 1 clique no e-mail,
confirmação de e-mail (double opt-in), página pública de cada edição, arquivo, sitemap/robots, feed RSS (`/feed.xml`), keep-alive do Supabase.

## O que ficou de fora (de propósito)
Mercado Pago, Pix, cupom, certificados, assinatura de presente, divisão de receita, área "minha conta" e lembretes de pagamento.
O Ponto Cego é gratuito. Se um dia virar pago, esses módulos estão no projeto do Pavinatto e podem ser trazidos.
Também saiu o teste A/B de assunto (a Sender manda a campanha para a lista inteira, então dividir duplicaria o e-mail).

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

### 2b. Indicação de leitores ("Lembrou de alguém?")
Rode `supabase/migration_003_referrals.sql` no SQL Editor do Supabase (uma vez; só cria uma tabela nova). Todo e-mail de edição enviado depois do deploy ganha o botão "Mandar uma cortesia" (`/indicar?t=TOKEN`). O amigo recebe a última edição enviada, por e-mail avulso (pelo provedor ativo), e quem indicou ganha um agradecimento quando o amigo confirma. Painel em Admin > Indicações. Limites: 5 indicações por leitor e 10 por IP em 24 h.

### 3. E-mails do domínio (ImprovMX), antes da Sender
`oi@` e `edicao@ptcego.com.br` precisam chegar na sua caixa (a Sender manda um e-mail de confirmação para o remetente). Crie os aliases e os 2 registros MX no DNS.

### 4. Provedor de e-mail (Sender ou Brevo)
O envio usa o provedor escolhido em `EMAIL_PROVIDER` (`sender` ou `brevo`, padrão `sender`). Dá para deixar as chaves dos dois na Vercel e trocar só essa variável (depois, Redeploy). Modo `both` (somar os limites grátis): a Sender recebe os leitores mais antigos até `SENDER_DAILY_LIMIT` (450) e o excedente vai pelo Brevo até `BREVO_DAILY_LIMIT` (280). Cada leitor recebe por um provedor só (sem e-mail em dobro). Se a lista passar de 730, o envio é bloqueado antes de sair qualquer e-mail. Se um provedor falhar no meio, a edição fica "falhou" e o reenvio pula a parte que já saiu. E-mails avulsos (confirmação, senha, teste) usam sempre a Sender.
Remetente único das edições e e-mails automáticos: `edicao@ptcego.com.br` (`SENDER_FROM_EMAIL`, `BREVO_FROM_EMAIL` e `EMAIL_PUBLIC_SENDER`). Contato e resposta: `oi@ptcego.com.br` (`EMAIL_REPLY_TO`). Na campanha da Sender o campo `reply_to` é o endereço exibido como remetente, então o código manda `edicao@` nele; na Brevo os campos são separados e a resposta da campanha vai para `oi@`.
Antes de cada envio o sistema espelha a lista do Supabase no provedor ativo, então a troca não perde leitores.
Cuidado ao trocar: quem cancelou pelo rodapé de um provedor só é descoberto enquanto as chaves desse provedor estiverem cadastradas (Sender: lido do grupo; Brevo: pelo webhook). Por isso, mantenha as chaves dos dois.

#### 4a. Sender
1. Crie a conta em sender.net (plano grátis: 2.500 assinantes e 15.000 e-mails por mês; a Sender põe a marca dela no rodapé).
2. Subscribers > Groups: crie o grupo "Ponto Cego" e não precisa anotar o ID: o sistema encontra o grupo pelo nome (`SENDER_GROUP_ID` é opcional).
3. Settings > API access tokens: gere uma chave e copie na hora (`SENDER_API_KEY`).
4. Settings > Domains / Sender: cadastre o remetente (para o teste, um Gmail que você abra; depois `edicao@ptcego.com.br`) e autentique `ptcego.com.br` (DKIM e DMARC; deixe um único SPF no domínio). Coloque o e-mail confirmado em `SENDER_FROM_EMAIL`.
5. O campo personalizado `token` é criado sozinho no primeiro cadastro. Ele identifica o leitor nos links da enquete.
6. Cancelamentos: webhook da Sender é só de plano pago, então não usamos. Antes de cada envio, e todo dia às 07:00 de Brasília (`/api/cron/sync-sender`), o sistema lê o grupo e passa para o Supabase quem cancelou pelo rodapé ou deu erro. Quem cancelou nunca é recolocado no grupo.
7. Plano gratuito: 15.000 e-mails por mês (cerca de 500 leitores com envio diário). Confira antes de a lista crescer.

### 5. Vercel
1. Add New > Project > importe o repositório (detecta Next.js sozinho).
2. Cadastre todas as variáveis do `.env.example`. `CRON_SECRET` = texto aleatório longo. `APP_URL` e `NEXT_PUBLIC_APP_URL` = `https://www.ptcego.com.br`.
3. Settings > Domains: `www.ptcego.com.br` (principal) e `ptcego.com.br` redirecionando para o www. Use os registros DNS que a Vercel mostrar.
4. Redeploy depois de mudar variáveis.
5. Cron: `vercel.json` roda `/api/cron/sync-sender` às 10:00 UTC e `/api/cron/editions` às 11:00 UTC (08:00 de Brasília), 1x por dia cada, limite do plano Hobby. Edição agendada sai na primeira passada depois do horário escolhido. Para horário exato, use plano Pro e troque o `schedule`.

### 6. Manter o Supabase gratuito ativo
No GitHub, Settings > Secrets and variables > Actions: crie `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Na aba Actions, rode "Keep Supabase Alive" uma vez.

### 7. Testar
1. Abra `/admin/login` e entre.
2. Leitores > adicione seu próprio e-mail. Edições > abra a 001 > "Enviar teste".
3. No site, inscreva outro e-mail: deve chegar o e-mail de confirmação; clique e veja o leitor ficar "Ativo".
4. Na edição, "Enviar agora" e confira nos Envios e no painel de Campaigns da Sender.
5. Confira no e-mail real: nome, links da enquete e "Cancelar inscrição".
6. Muro: abra uma edição numa janela anônima (deve aparecer cortada com o convite). Assine com um e-mail seu, confirme pelo e-mail e veja a edição abrir inteira. Teste também "Já assino" e o botão "Ler no site" do e-mail.

## Rotina diária
Admin > Edições > Nova edição (já sugere o próximo número). Os botões **Sugerir assunto** e **Sugerir livro** copiam um pedido pronto para colar na sua IA, já com o histórico das edições (não repete assunto nem livro). Cole a resposta em "Colar edição inteira", ponha o **[corte]** (veja "Muro de cadastro" abaixo) > Pré-visualizar > Enviar teste > Agendar ou Enviar agora.
Dá para **apagar** qualquer edição, rascunho, no ar ou já enviada (só não durante o envio). As seguintes descem um número (005 vira 004), enviadas ou não. Edição enviada pede para digitar APAGAR; o link dela nos e-mails deixa de funcionar e, nas seguintes, o link antigo passa a abrir outra edição.
Enviar publica a edição no site junto (o e-mail tem o botão "Ler no site"). "Publicar no site (sem enviar)" também existe.

## Muro de cadastro (leitura completa só para assinantes)
No site, quem não está na lista lê só o começo de cada edição (cortado no ponto de maior tensão) e vê o convite para assinar de graça. O resto do texto não vai para o navegador de quem não assinou. Assinante vê tudo.
- **Onde cortar:** no texto da história, escreva `[corte]` sozinho em uma linha, logo depois da frase mais tensa (de 110 a 180 palavras desde o início). O prompt da IA já pede isso. Sem `[corte]`, o site corta sozinho perto de 130 palavras. No e-mail o texto sai completo e o marcador some.
- **Como o assinante entra:** ao confirmar o cadastro (volta para a edição que lia), pelo botão "Ler no site" do e-mail, ou em "Já assino" (recebe um link de acesso por e-mail). Fica salvo no aparelho por 1 ano; quem se descadastra perde o acesso.
- **Desligar o muro:** `LEITURA_LIVRE=1` na Vercel abre todas as edições para todo mundo (redeploy).
- **Você no painel:** "Ver no site" mostra a edição cortada para você também. Para ler inteira, use "Já assino" com o e-mail de assinante, ou `LEITURA_LIVRE=1` por um momento.
- **Busca (Google):** o robô vê só o começo da edição; a página avisa que o resto exige cadastro. Cada link de acesso por e-mail conta no limite de envio do plano.
- Detalhes técnicos: `lib/newsletter/teaser.js`, `lib/leitor.js`, `pages/api/{leitura,entrar,entrar-por-email}.js`, `components/EditionGate.js` (e a seção 05/12/2026 do CONTINUIDADE_PONTO_CEGO.md).

## Pontos para conferir (não consegui testar sem suas contas)
- Variáveis da Sender no HTML: `{{ token }}` (campo personalizado) e `{$unsubscribe_link}` (rodapé). Nos testes elas aparecem em texto cru. No primeiro envio real, abra o e-mail e confira o link "Cancelar inscrição" e os links da enquete. Se algum aparecer cru, ajuste `SENDER_TOKEN_TAG` / `SENDER_UNSUB_TAG` na Vercel.
- Leitura do grupo (`GET /groups/{id}/subscribers`) e criação do campo `token`: confira no primeiro envio que os leitores entram no grupo e que o campo existe em Subscribers > Fields.
- Termos de uso e Política de Privacidade são um rascunho: peça revisão antes de divulgar. Inclua o cookie de acesso do muro (`pc_leitor`, `pc_ok`) e o `pc_nome` (nome do leitor, guardado no aparelho).
- Primeiro deploy: rode `npm run build` e veja home, arquivo, uma edição e o painel em 390px e 1280px. As fontes (Playfair e Inter) só carregam de verdade com internet.
- No Gmail, "Mostrar original" de uma edição: SPF, DKIM e DMARC = PASS. `SENDER_FROM_EMAIL` é o endereço que o aviso de spam manda o leitor salvar.
- Links antigos `ptcego.com.br/#edicao-001` (e-mails já enviados) são redirecionados para `/edicoes/001` pelo navegador.
- Edições "pauta" de exemplo do site antigo não foram migradas (só a 001).

## Segurança
Chaves só nas variáveis da Vercel. O painel exige login e confere a função de administrador no banco a cada chamada. O cron só roda com `CRON_SECRET`.

## Configuração do Brevo (se for usar)
1. Contatos > Listas: crie uma lista e anote o número (`BREVO_LIST_ID`).
2. SMTP e API > Chaves de API: gere uma (`BREVO_API_KEY`).
3. Remetentes e domínios: cadastre o remetente (`BREVO_FROM_EMAIL`) e, depois, autentique `ptcego.com.br`.
4. Webhook (cancelamentos pelo rodapé do Brevo): Webhooks > Marketing > Add. URL `https://www.ptcego.com.br/api/brevo/webhook?secret=SEU_BREVO_WEBHOOK_SECRET` (mesmo texto em `BREVO_WEBHOOK_SECRET`). Marque unsubscribe, hard bounce e spam.
5. Plano gratuito: 300 e-mails por dia.
6. Variáveis do Brevo no e-mail: `{{ contact.TOKEN }}` e `{{ unsubscribe }}` (ajustáveis por `BREVO_TOKEN_TAG` / `BREVO_UNSUB_TAG`).

## Chavinha de áudio ("Ouvir esta edição")
`components/OuvirEdicao.js`, a mesma engenharia da chavinha do Sem Mimimi. A voz é a do aparelho do leitor (speechSynthesis do navegador): custo zero, sem API e sem arquivo de áudio.
- Fica logo abaixo da linha "Edição nº…", nos dois formatos (livre e o de seções).
- Lê o que está na tela na hora do toque: quem não assinou ouve só o trecho aberto e, no fim, o convite para deixar o e-mail; o assinante ouve tudo. Ouve os nomes das seções; pula botões, fontes, links, compartilhar e navegação.
- Voz feminina ou masculina (quando o aparelho tem as duas, a escolha fica guardada) e 4 velocidades.
- O e-mail ganhou o link "🎧 Ouvir esta edição" no topo. Ele abre a edição com `?ouvir=1` (passando por `/api/entrar` no caso do assinante), e a chavinha aparece em destaque esperando o toque (o navegador não deixa a voz começar sozinha).
- Medição (Vercel Analytics): `audio_edicao_ouvir` (origem `email` ou `site`) e `audio_edicao_fim` (`trecho` ou `completa`).
- Estilo: fim de `styles/globals.css`.
