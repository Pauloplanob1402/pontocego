# PROGRESSO — Ponto Cego (app Next.js + Supabase + Sender, ou Brevo)
Base: cópia da engenharia do projeto Sem Mimimi/Pavinatto. Admin único: Paulo Nascimento.
Decisão: Ponto Cego é GRATUITO (newsletter diária). Pagamentos/Pix/cupom/presente/certificado/receitas/depoimentos/doação removidos.

## ESTADO ATUAL E PENDÊNCIAS (leia primeiro, atualizado em 05/12/2026)
Pronto: site público redesenhado, painel, editor, envio e agendamento, saudação por horário, renumeração ao apagar, títulos em destaque, aviso de spam, e-mail enxuto, Sugerir assunto/livro, limpeza do código legado, RSS, **muro de cadastro** (leitura completa só para assinantes).
Pendente (do lado do Paulo, nada disso é código):
- [ ] `npm run build` no primeiro deploy e conferir home, arquivo, edição e painel no celular e no computador.
- [ ] Vercel: `SENDER_FROM_EMAIL` (e `EMAIL_PUBLIC_SENDER`, se quiser outro) corretos; `LEITURA_LIVRE` vazio.
- [ ] Teste do muro: janela anônima (edição cortada), assinar, confirmar, edição abre inteira; "Já assino"; botão "Ler no site" do e-mail.
- [ ] Primeiro envio real: `{{ token }}` e `{$firstname}` viram valores; "Mostrar original" com SPF/DKIM/DMARC = PASS.
- [ ] Fontes reais (Playfair e Inter) no ar.
- [ ] Revisar Termos e Política de Privacidade (incluir cookies `pc_leitor`, `pc_ok` e `pc_nome`).
- [ ] Decidir se a terracota fica em barras e etiquetas ou só em botões.
Opcional futuro: botões de IA direto no painel (API da Anthropic, tem custo); freio de e-mails de acesso em tabela do Supabase.

## 07/12/2026: prompt v2.1 e leitor de edição mais tolerante
- Problema visto no painel: "Ponto cego: vazio" depois de colar a edição. Causa: a IA escreveu o rótulo com outro nome (ex.: "Ponto cego da edição:") e o leitor (`lib/newsletter/paste.js`) só aceitava "Ponto cego", "Frase do ponto cego" e "Frase". Agora aceita "(O) ponto cego (da edição / central / de hoje)" e "Descoberta (central)".
- O prompt v2 do Paulo, como veio no anexo .txt, tinha perdido as quebras de linha e os marcadores (# ## > -): rótulos colados na mesma linha ("Pergunta: ... Apoio: ..."). Se a IA copia isso, o painel perdia campos. Duas correções: (1) prompt corrigido com "um campo por linha" e símbolos de volta; (2) o leitor agora separa rótulos colados na mesma linha (e "Ideia-chave:/Para levar hoje:/Fontes:" no fim do último parágrafo).
- `PROMPT-EDICAO.md` é o prompt v2.1; é o mesmo texto do botão "Copiar prompt para IA" (`AI_PROMPT` em paste.js). Mudanças do v2 para o v2.1: tirou "matinal/Bom dia/Até amanhã/abre a manhã" (o e-mail usa saudação do horário e "Até a próxima"); voltou o ponto de corte `[corte]` do muro de cadastro; nova seção Brevidade Inteligente (frases até 22 palavras, título até 8, linha fina até 14, ponto cego até 20); regra de ouro do formato.
- Texto do topo do site: "Em poucos minutos" / "Leitura de 4 a 6 minutos" (CAFÉ=4 min, CAFÉ+=6 min).

## 07/12/2026: abertura curta (Brevidade Inteligente)
- Regra do Paulo: textos de abertura curtos, seguindo o livro "Brevidade Inteligente"; tudo com visual leve, acolhedor e responsivo para celular (regra mais importante).
- Textos do topo ficam em `lib/site.js` (`heroTitulo`, `heroSub`, `heroMeta`, `promessa`) e são usados em `pages/index.js` e `SubscribeBox.js`. Para mudar, edite só lá.
- Título: "Todos veem a notícia. Poucos veem o ponto cego." Apoio: "O detalhe psicológico por trás do que acontece. Em 5 minutos."
- CSS no fim de `styles/globals.css`: título maior e mais curto, barra terracota no kicker, botão de largura total no celular.

## 07/12/2026: logo (letra P com ponto terracota)
- Arquivos em `public/`: `logo.svg` (mestre, formato BIMI/SVG Tiny PS), `logo-512.png`, `logo-email.png` (192 px, usado nos e-mails), `apple-touch-icon.png`, `favicon.svg` (com cantos arredondados) e `favicon-48.png`.
- Onde aparece: cabeçalho e rodapé do site (`SiteLayout.js` + `.logo-mark` no CSS), `<head>` (`_document.js`), painel (`AdminLayout.js`), e-mail da edição (os dois modelos, em `emailTemplate.js`) e e-mails de sistema (`transactional.js`).
- E-mail usa `${base}/logo-email.png`: precisa do site no ar para a imagem carregar. Para trocar o logo, substituir os PNG/SVG de `public/` mantendo os nomes.
- Foto de perfil da conta Google (logo no Gmail): usar `logo-512.png`. Falta trocar `og.png` (imagem de compartilhamento) se quiser o logo nela.

## 07/12/2026: apagar sempre e tela de Edições clara
- **Apagar**: vale para qualquer edição (rascunho, no ar ou enviada; só bloqueia enquanto envia). Enviada/no ar pede digitar APAGAR. `edition-action.js` agora renumera TODAS as seguintes (005 -> 004...), inclusive as já enviadas (escolha do Paulo: numeração sem buracos). Efeito colateral aceito: link antigo de e-mail das seguintes passa a abrir outra edição; votos e envios da apagada somem (cascade).
- **Tela Edições** (`pages/admin/edicoes/index.js`): colunas "E-mail" e "No site" viraram uma só, "Situação" (No ar / Rascunho / Fora do ar, com a frase explicando e o estado do e-mail), mais filtros com contagem.
- Visto no painel: a 004 estava Rascunho e No ar ao mesmo tempo (página pública sem e-mail enviado). Agora aparece como "No ar · e-mail não enviado" (laranja).

## Histórico das primeiras etapas (concluído)

### Feito
- [x] Cópia da base para /home/claude/ponto-cego-app

### Fazer (concluído)
- [x] Removidos módulos Pavinatto (arquivos apagados; faltam limpar referências em envios.js, cron, assinantes.js, AdminLayout, index, SiteLayout, _document)
- [x] Novo schema.sql limpo + primeiro-admin.sql (Paulo) feitos
- [x] /api/subscribe gratuito -> Supabase + Brevo (feito); site público (home, sobre, arquivo, edição, termos, privacidade) feito; CSS novo feito
- [x] Admin limpo (menu: Início, Assinantes, Edições, Envios, Administradores); cron limpo
- [x] Visual Ponto Cego feito
- [x] provider Brevo fixo; textos Sem Mimimi trocados (falta conferir nova.js e build)
- [x] .env.example, README, build OK
- [x] Zip final gerado (ponto-cego-app.zip)

## Etapa 5 — Edição no formato livre
- Novas edições usam o formato "livre": título, linha fina, tema, texto num editor simples (colar e editar), ideia que fica e fontes.
- "Colar a edição inteira (texto da IA)" preenche tudo de uma vez. O prompt para IA está em PROMPT-PONTO-CEGO.md (botão "Copiar prompt para IA").
- Novo layout do e-mail e da página pública (lib/newsletter/emailTemplate.js, components/EditionView.js, styles/globals.css).
- Edições antigas (5 seções) continuam abrindo e enviando como antes.

## Etapa 6 — Troca do Brevo pela Sender (02/12/2026)
- Decisão do Paulo: usar a Sender (já usada no Sem Mimimi). Motivo: Brevo grátis limita 300 e-mails/dia; Sender grátis dá 2.500 assinantes e 15.000 e-mails/mês.
- `lib/email/brevo.js` -> `lib/email/sender.js` (contatos, grupo, campanha, e-mail avulso). Removidos: `lib/sender/client.js` (cópia do Sem Mimimi), `pages/api/brevo/webhook.js`.
- Webhook da Sender é só de plano pago: cancelamentos/bounces são lidos do grupo antes de cada envio (`syncSubscribers` -> `applyBlocked` em `dispatch.js`) e por `/api/cron/sync-sender` (10:00 UTC, vercel.json).
- Variáveis de ambiente novas: SENDER_API_KEY, SENDER_GROUP_ID, SENDER_FROM_EMAIL, SENDER_FROM_NAME, SENDER_SYNC_REMOVE (opcionais: SENDER_TOKEN_TAG, SENDER_UNSUB_TAG). Removidas as BREVO_*. APP_URL/NEXT_PUBLIC_APP_URL iguais.
- Merge tags centralizadas em `lib/email/mergeTags.js`.
- A CONFERIR no primeiro envio real: tags `{{ token }}` e `{$unsubscribe_link}`; paginação do `GET /groups/{id}/subscribers`; criação do campo `token`.
- Próximo: Paulo cria conta/grupo/chave na Sender, preenche variáveis na Vercel, Redeploy, "Enviar teste" e depois um envio real para o próprio e-mail.

## Etapa 6b — Dois provedores ao mesmo tempo (02/12/2026)
- `lib/email/provider.js` agora escolhe por `EMAIL_PROVIDER` (`sender` padrão | `brevo`). Todo o código importa só dele. `brevo.js` e `/api/brevo/webhook` voltaram.
- Para trocar: mudar `EMAIL_PROVIDER` na Vercel e fazer Redeploy. Chaves dos dois podem ficar cadastradas.
- Merge tags por provedor em `lib/email/mergeTags.js` (lidas na hora do uso).
- `findBlocked` (cron sync-sender e envio) lê cancelamentos da Sender mesmo com Brevo ativo, se a chave da Sender existir.

## Etapa 6c — Modo "both" (somar limites grátis) (02/12/2026)
- `EMAIL_PROVIDER=both`: `planParts` em `dispatch.js` divide a lista por ordem de cadastro: Sender até SENDER_DAILY_LIMIT (450), excedente no Brevo até BREVO_DAILY_LIMIT (280); acima de 730 bloqueia antes de enviar.
- Cada provedor recebe o HTML com as próprias merge tags (`buildEditionEmailHtml(ed, { provider })`).
- Envio parcial: `campaign_id = "partial:sender=ID,..."`; cron marca "failed" (não "sent"); reenvio pula a parte já enviada.
- Cancelamentos: Sender lida do grupo (`findBlocked`, agora também antes de envios no modo brevo/both); Brevo via webhook.
- Não testado com contas reais.
- Etapa 6d: SENDER_GROUP_ID opcional; sender.js acha o grupo pelo nome "Ponto Cego" (GET /groups). Formato da resposta a confirmar no 1º uso.

## Etapa 7 — Sistema de indicação (02/12/2026)
- Integrado o pacote ponto-cego-indicacao.zip: `lib/referral/{send,convert}.js`, `pages/indicar.js`, `pages/api/referral/create.js`, `pages/admin/indicacoes.js`, `supabase/migration_003_referrals.sql`, bloco no e-mail e estilos.
- Adaptado ao provedor escolhido: `referral/*` usam `lib/email/provider`; `emailTemplate.js`, `subscribers.js`, `confirm.js` mantêm as trocas Brevo/Sender (pushToProvider, tokenTag/unsubTag por provedor).
- Verificado: build OK (rotas /indicar, /api/referral/create, /admin/indicacoes); render do e-mail: tags corretas em sender e brevo, link /indicar com token, e-mail de cortesia sem tags cruas.
- Fazer: rodar migration_003 no Supabase; testar na prática (indicar o próprio e-mail secundário).

## Etapa 8 — Diagnóstico do e-mail (03/12/2026)
- Paulo configurou Sender, ImprovMX (aliases *, comercial, contato, edicao, oi -> newspontocego@gmail.com), Vercel e Supabase; e-mails não saíam.
- Código da Sender conferido com a documentação oficial (POST /message/send, POST /campaigns, /campaigns/{id}/send): formato correto. Causa provável: remetente/domínio não verificado na Sender, SPF duplicado (ImprovMX + Sender) ou variável faltando na Vercel.
- NOVO: `/admin/diagnostico` (menu "Diagnóstico e-mail") + `/api/admin/email-check` + `lib/email/diagnose.js`: confere variáveis, chave/grupo da Sender, MX/SPF/DMARC e faz envio de teste real, com instrução do que corrigir.
- "Enviar teste" na edição agora explica o erro em português (explainEmailError).
- O erro 400 em /api/admin/edition-action visto no console é o botão Publicar numa edição incompleta (esperado), não é e-mail.
- Próximo: Paulo abre /admin/diagnostico, corrige o que marcar "Corrigir", roda o teste, depois envio real.
- 04/12/2026: teste real OK pela Sender (e-mail chegou). Bug corrigido: `listGroup` (sender.js) tratava grupo vazio (400 "no active subscribers") como erro, o que derrubaria o 1º envio real e o diagnóstico. Agora grupo vazio = lista vazia.
- Brevo: domínio ptcego.com.br autenticado; webhook de saída (E-mail de marketing: inscrição cancelada, hard bounce, reclamação) criado apontando para /api/brevo/webhook?secret=...
- Vercel: EMAIL_PROVIDER=both desejado; CRON_SECRET e BREVO_WEBHOOK_SECRET regenerados (sem espaços).

## Evolução — Etapa 1 (04/12/2026): nome do leitor + WhatsApp de verdade
- **Nome obrigatório no cadastro**: `SubscribeBox` (home, /assinar, fim de cada edição) agora tem o campo "Seu nome" e envia `nome` ao `/api/subscribe`. Antes ele nunca era enviado. A API recusa nome vazio/inválido (`nome_invalido`); regras em `lib/names.js` (`cleanName`, `isValidName`, `firstName`).
- **Chamar pelo nome no e-mail**: toda edição abre com "Bom dia, {primeiro nome}. ☕ Sua leitura de hoje leva N min." e fecha com "Até amanhã, {primeiro nome}." Merge tag em `lib/email/mergeTags.js` (`nomeTag`: Sender `{$firstname}`, Brevo `{{ contact.FIRSTNAME }}`; ajustáveis por SENDER_NAME_TAG / BREVO_NAME_TAG). Leitor sem nome entra no provedor como "leitor" (nunca "Bom dia, ."). Cortesia de indicação usa o nome do amigo; e-mail de teste usa "leitor".
- **Provedores**: Sender e Brevo recebem só o primeiro nome. A sincronização antes do envio corrige nomes novos/editados (Brevo sempre; Sender se a API devolver `firstname`).
- **Site**: o nome fica no aparelho (localStorage `pc_nome`) e a home e as edições mostram "Bom dia, Paulo." O link "Ler no site" do e-mail leva `?n=Nome`; o site guarda e limpa o endereço. Links de compartilhar nunca levam nome.
- **WhatsApp**: `lib/share.js` monta a mensagem (codificada) e o link real da edição com utm_source=whatsapp. No e-mail: botão "Compartilhar no WhatsApp" na edição inteira e na ideia que fica. No site: botões viraram links reais (`<a href="https://wa.me/?text=...">`), mais o bloco "Gostou?" (`ShareBar`) em toda edição.
- **Admin**: "Adicionar leitor" exige nome; botão "Editar nome" por leitor (`action: rename`); leitores antigos aparecem como "sem nome".
- **E-mails de confirmação e boas-vindas** chamam pelo nome; a boas-vindas pede 1 resposta ("qual assunto você quer ver por outro ângulo?").
- **Prompt dos Textos v1**: `PROMPT-TEXTOS-v1.md` = o botão "Copiar instruções para IA" (`AI_PROMPT` em `lib/newsletter/paste.js`). Mesmos marcadores; o "Preencher campos" continua igual.
- Verificado: build OK (com fontes locais, pois o sandbox não alcança o Google Fonts); render do e-mail (sender, brevo, teste, cortesia) sem tag crua fora das esperadas; cadastro recusa sem nome / nome com @ ou link / e-mail inválido; honeypot segue ok.
- A CONFERIR no 1º envio real: se `{$firstname}` (Sender) vira o nome no e-mail da campanha; se não, ajustar SENDER_NAME_TAG na Vercel.
- Próximo (Etapa 2, só com OK): Sugerir assunto e Sugerir livro.

## Correção — convite dizia "Pronto!" sem enviar (04/12/2026)
- A tela mostrava "O convite está a caminho", frase que só saía do campo-isca (ou de versão antiga publicada). O campo se chamava `website`, nome que preenchimento automático pode completar.
- Campo renomeado para `pc_isca` (readOnly + ignorar gerenciadores de senha) em /indicar e no cadastro; isca preenchida agora devolve erro, nunca sucesso.
- `supabase/diagnostico_indicacao.sql`: relatório somente leitura das indicações.

## Entregabilidade Gmail — Etapa 1 + convite mínimo (04/12/2026)
- Causa do spam no screenshot: o convite de /indicar ia como e-mail frio com a EDIÇÃO INTEIRA em HTML pesado, dezenas de links (wa.me, feedback, utm), assunto "Nome, X lembrou de você: <título>", sem List-Unsubscribe e sem texto puro bom.
- `lib/email/text.js` (HTML -> text/plain), `lib/email/deliverability.js` (Reply-To real, List-Unsubscribe + One-Click).
- `sender.js`/`brevo.js`: e-mail avulso sempre multipart (html + text), Reply-To = oi@ptcego.com.br (env EMAIL_REPLY_TO), aceita `headers` e `fromName`; Sender: se recusar headers extras, reenvia sem eles e loga. Campanhas: reply_to unificado.
- `lib/referral/inviteEmail.js`: convite curto (1 botão, sem UTM, sem imagem, ~2,7 KB), "Fulano via Ponto Cego", convite a responder. `send.js` usa ele.
- `/descadastrar` (rewrite em next.config.js): `?t=`/`?token=` -> /api/unsubscribe; `?r=` -> /api/referral/optout. GET confirma, POST executa e atende o One-Click do Gmail.
- A CONFERIR: "Mostrar original" no Gmail do convite: List-Unsubscribe, List-Unsubscribe-Post, Reply-To, SPF/DKIM/DMARC = PASS. A Sender documenta `headers` só como X-/charset; se ignorar List-Unsubscribe, enviar o convite pelo Brevo.
- Campanhas da edição: cabeçalhos de descadastro e texto puro são do provedor (API de campanha não expõe). Template da edição ainda não foi enxugado (Etapa 2 restante).

## 04/12/2026 (noite): saudação por horário, renumeração, títulos e entregabilidade Etapa 2
- **Saudação**: `saudacaoEmail()` em `lib/names.js` (horário de Brasília): Bom dia (5h-12h) / Boa tarde (12h-18h) / Boa noite (18h-5h), com emoji e frase de apoio adequados. O site usa o mesmo horário.
- **Apagar edição**: `edition-action.js` fecha o buraco (005 -> 004...) só se nenhuma edição posterior já foi enviada (número de edição enviada fica no link do e-mail, nunca se renumera).
- **Títulos do site**: bloco "Títulos chamativos" no fim de `styles/globals.css` (edição do dia em faixa escura, cartões com barra terracota).
- **Entregabilidade Etapa 2** (e-mail da edição enxugado): 16 -> 11 links. Fontes sem endereço ficam em texto (sem link de busca do Google), um único botão de WhatsApp (na "ideia que fica"), bloco "Gostou?" só com "Responder esta edição" (resposta é o melhor sinal para o Gmail).
- **Aviso de spam** para o leitor: linha no topo da edição, na confirmação, nas boas-vindas, em /confirmado e na tela de sucesso do cadastro ("olhe Spam/Promoções, clique em Não é spam, salve o remetente"). Desliga o aviso do e-mail com EMAIL_AVISO_SPAM=0.
- **Remetente real**: `remetenteEmail()` (lib/site.js) mostra ao leitor o endereço que de fato envia (EMAIL_PUBLIC_SENDER, senão SENDER_FROM_EMAIL). Antes o site pedia para salvar edicao@ enquanto o e-mail saía de oi@.
- A CONFERIR: "Mostrar original" no Gmail (SPF/DKIM/DMARC = PASS) e se SENDER_FROM_EMAIL na Vercel é o endereço que você quer divulgar.

## Evolução — Etapa 2 (04/12/2026): Sugerir assunto e Sugerir livro
- Botões **Sugerir assunto** e **Sugerir livro** ao lado de "Copiar instruções para IA" (editor estruturado e livre). Cada um chama `POST /api/admin/suggest-prompt`, que monta um pedido pronto (`lib/newsletter/suggest.js`) com o histórico real das edições e copia para a área de transferência. Sem chave de API e sem custo: a IA continua sendo a que você já usa (colar e trazer a resposta).
- **Assunto**: 5 opções para o Ponto Cego (tema, título provisório, cena, versão conhecida, pergunta que ninguém fez, por que hoje, fontes), com busca na web, lista das últimas 40 edições (para não repetir) e contagem de temas das últimas 14 (para equilibrar).
- **Livro**: 5 livros reais em português para A Pausa, no formato dos campos (Tipo, Título, Autor, Por que, Pergunta), ligados ao título e ao ponto cego da edição aberta, sem repetir livro/autor já indicado. A resposta cola direto em "# A PAUSA" no "Colar edição inteira".
- Opcional futuro: chamar a API da Anthropic direto do painel (precisa de ANTHROPIC_API_KEY e tem custo por uso).

## 04/12/2026 (noite): limpeza e desempenho
- Ver "Atualização 04/12/2026" no CONTINUIDADE_PONTO_CEGO.md: código legado removido (~2.100 linhas), fontes de 8 para 3 arquivos, CSS do painel fora das páginas públicas, edição lida com 3 consultas pequenas em vez de baixar todas, RSS, JSON-LD, 500 amigável, polimento de CSS (toque, movimento, foco).
- Pendente do lado do Paulo: `npm run build` no primeiro deploy e conferir visualmente home, arquivo, uma edição e o painel no celular.

## 05/12/2026 — Muro de cadastro grátis (leitura completa só para assinantes)
**Modelo** (o dos grandes veículos como degrau antes do pagamento, o "registration wall"): o leitor lê o começo, a história é cortada no ponto de maior tensão, e o resto abre com o e-mail dele. Grátis, mas só para quem está na lista.
- **Corte** (`lib/newsletter/teaser.js`): manual com `[corte]` sozinho em uma linha (ou no meio de um parágrafo), ou automático (~130 palavras, terminando numa frase no meio de um parágrafo; texto curto é cortado em ~60%). A IA já recebe a instrução (`AI_PROMPT`, seção 3B) e o editor mostra a dica. O marcador some do e-mail e da leitura completa.
- **O que fica aberto**: Espelho do Dia (a pergunta), título, linha fina, ponto cego, começo do texto, títulos das 3 notas do Radar, o número do Fora de Série e o tipo da indicação da Pausa. **Trancado**: resto da história, ideia-chave, Para levar, fontes, texto do Radar, Fora de Série, Pausa.
- **Segurança**: o resto NUNCA vai para quem não assina (nem no HTML, nem no JSON da página, nem no `/_next/data`, nem no cache da CDN). `[numero].js` só põe `teaserOf(edição)` nas props; a edição completa só sai de `/api/leitura` (assinante ativo, `private, no-store`). A página pública é igual para todos, então continua cacheada.
- **Acesso**: cookie HttpOnly `pc_leitor` = token do assinante (o mesmo uuid dos links do e-mail), conferido no banco a cada leitura (descadastrou, perdeu o acesso); cookie `pc_ok` é só uma bandeira para a página não piscar o convite (`<html class="pc-ok">`, script no `_document`). O cookie é gravado: ao confirmar o cadastro (`/api/confirm`, volta para a edição que a pessoa lia); pelo link "Ler no site" do e-mail (`/api/entrar?t=<token>`, redireciona e o token não fica no endereço); por "Já assino" (`/api/entrar-por-email`, manda um link de acesso, resposta sempre igual, com freio por IP e por e-mail, `lib/throttle.js`).
- **E-mail**: `readUrl` (emailTemplate) agora aponta o "Ler no site" para `/api/entrar`. Os links de compartilhar NUNCA levam token. Convite por indicação (cortesia) e e-mail de teste continuam com o link comum.
- **Google**: JSON-LD com `isAccessibleForFree: false` e `hasPart` `.gate-card` (conteúdo com cadastro, para não ser tratado como disfarce). O robô vê o começo da edição, não o texto inteiro (é o preço de não entregar o resto a ninguém). Se quiser indexar o texto todo, é preciso liberar o Googlebot verificado, o que tem risco; não foi feito.
- **Desligar**: `LEITURA_LIVRE=1` na Vercel abre tudo. O painel "Ver no site" mostra a edição cortada para o admin também (use "Já assino" com seu e-mail de assinante, ou LEITURA_LIVRE=1 por um momento).
- **Removido**: `pages/api/editions.js` (lia a tabela antiga `newsletters`, sem uso).
- **Testado** (banco simulado): 20 verificações. Cookie só para assinante ativo; pendente, descadastrado, token inválido e tag não resolvida não ganham acesso; 5 formas de redirecionamento aberto bloqueadas; `/api/leitura` 401 sem acesso; props da página sem nenhum trecho trancado; `[corte]` some do e-mail e da leitura; `LEITURA_LIVRE=1` desliga o muro. NÃO testado aqui: `next build` e a tela no navegador.

## 05/12/2026: aviso de caixa de entrada único no site
- `AVISO_CAIXA` (lib/site.js): "Não achou na caixa de entrada? Olhe o Spam: se estiver lá, clique em “Não é spam” e salve o remetente nos contatos." Usado em SubscribeBox (4 mensagens), EditionGate ("Já assino") e /confirmado. Sem endereço fixo, para valer enquanto o remetente (Sender/Brevo) é trocado para edicao@. Os e-mails (confirmação, boas-vindas, edição) ainda mostram o endereço real lido de SENDER_FROM_EMAIL.

## 05/12/2026: sem promessa de horário (gatilho da surpresa)
- O Ponto Cego não é newsletter matinal: edições saem em qualquer hora (ex.: 09h40, 10h31, 14h58, 18h03). Todo texto que prometia "toda manhã", "amanhã de manhã", "Até amanhã" ou "newsletter matinal" foi trocado por "sem hora marcada" / "quando menos esperar" / "Até a próxima" (site, e-mails de confirmação e boas-vindas, convite, prompts da IA).
- Mantido de propósito: "diária"/"todo dia" (frequência, não horário) na tagline, Sobre, Termos e metadados. Decisão do Paulo se a promessa de frequência fica.
- A saudação do e-mail continua seguindo o horário do envio (Bom dia/Boa tarde/Boa noite), o que combina com envio a qualquer hora.

## 05/12/2026: copy de captação (decisões do Paulo)
- **Sem promessa de frequência nem de horário**: tirados "diária", "todo dia", "uma edição por dia" (site, metadados, Sobre, Termos, tagline, brand). A aposta é o inesperado ("sem hora marcada", "quando menos esperar").
- **Escassez honesta**: o Paulo pretende cobrar e ter patrocinadores, então a frase é "Grátis por enquanto" (formulário, convite do muro, bloco final).
- **Formulário**: título "Todo mundo olha para a mesma notícia. Poucos veem o que realmente está acontecendo.", botão "Receber a próxima edição" (no muro: "Ler o resto de graça"), nome mantido e destacado ("O seu nome vai no topo de cada edição").
- **Espelho do Dia** da última edição aparece acima do formulário da home (`.hero-espelho`).
- **Fim da edição**: assinante vê "Mande para quem só vê a manchete" + link para /indicar; quem lê sem ser assinante (muro desligado) vê o cadastro.
- Removido do texto: "1 clique" para sair (o descadastro tem uma página de confirmação).
- A revisar: Termos e Política de Privacidade para plano pago futuro, patrocínio e publicidade (identificar anúncio como publicidade).


## Matriz da edição espelhada com o prompt (v2.2)
- **Bug que motivou**: a IA escrevia "Fontes: ..." depois do Ponto cego de cada nota do Radar, mas a matriz não tinha campo para isso. O parser lia a linha como título da nota seguinte e tudo deslizava uma posição (título = fonte, título real dentro do Texto, nota 3 vazia).
- **Agora cada nota do Radar tem 5 campos**: Título, Tema, Texto, Ponto cego e **Fontes** (lista, uma por linha). Editor admin, site, e-mail e o prompt usam o mesmo molde. As fontes saem como links clicáveis no e-mail e no site.
- **Fonte única do prompt**: `PROMPT-EDICAO.md`. Depois de editar, rode `npm run prompt:sync` (gera o `AI_PROMPT` do botão "Copiar prompt").
- **Parser**: "Fontes:" dentro de uma nota é rótulo; dentro dele "- ..." é fonte, nunca título. Fonte colada no fim do Texto/Ponto cego é separada sozinha. O "Preencher campos" agora mostra "Confira antes de salvar" com avisos.
- **Edições antigas** (ex.: nº 009, fontes coladas no Ponto cego): `normalizeContent` separa na leitura, sem mexer no banco.
- **Bloqueio de publicação** diz qual nota e qual campo (ex.: "No Radar, nota 3: falta o título").
- **`npm test`**: confere que prompt, modelo, parser e edição casam campo a campo (38 campos) e reproduz o bug original. Rode antes de subir qualquer mudança no prompt ou no parser.
- E-mail sem o logo no cabeçalho (edições e transacionais).


## Auditoria prompt x matriz (v2.5): links obrigatórios, temas, campos trocados, temas sensíveis
- **Fonte sem link não publica nem envia.** Vale para o Ângulo Morto, cada nota do Radar e o Fora de Série (`fontesProblems` em `edition.js`). Edições já enviadas (status "sent") não são barradas. No e-mail e no site, a fonte com link vira o título clicável.
- **Detector de conteúdo no campo errado** (`leakProblems`): se um campo contém um rótulo ("Tema:", "Ponto cego:"...) ou o nome de uma seção, o painel avisa ao colar e bloqueia a publicação.
- **Temas**: a IA às vezes inventa ("Justiça", "Esporte", "Família…"). `TEMA_SINONIMOS` (paste.js) leva para um dos 5 temas e AVISA. O prompt traz a mesma tabela (seção 13) e o teste confere que as duas batem. Tema vazio bloqueia a publicação.
- **Correções automáticas com aviso**: assunto em CAIXA ALTA vira frase normal; "Tipo" inexistente cai em "Para ler"; "Número: 01" no Fora de Série é sinalizado como contador.
- **Prompt v2.5**: nomes das seções ("Ponto cego" x "Ângulo Morto"), link obrigatório em toda fonte, capítulo 12-B de temas sensíveis (família, cuidado com pais, saúde, luto...) e checklist ampliado. Fonte única: `PROMPT-EDICAO.md` (`npm run prompt:sync`).
- **Teste com resposta real**: `tests/fixtures/gpt-saida-real-012.txt` (saída do GPT da edição nº 012) roda pelo parser, e-mail e validações em `npm test`.


## Nomes e molde do Radar (v2.6)
- **A seção da história principal agora se chama "Ponto Cego"** (antes "Ângulo Morto"), no painel, site, e-mail, parser e prompt. O parser continua aceitando "# ÂNGULO MORTO" (IA antiga ou edições antigas). Chaves internas (`angulo`, `pontoCego`) não mudaram, então nada muda no banco.
- **A frase de uma linha do topo agora se chama "Descoberta"** (antes "Ponto cego" / "Frase do ponto cego"). No site e no e-mail o rótulo é "A descoberta". O parser aceita também "Ponto cego:" e "Resumo:" no topo.
- **O Radar não tem ponto cego.** Cada nota tem 4 campos: Título, Tema, Texto e Fontes. Se a IA mandar "Ponto cego:" na nota, o parser descarta e avisa. Edições antigas que têm esse campo continuam sendo exibidas normalmente.
- **Prompt**: arquivo único `PROMPT-EDICAO.md` (v2.6). Os arquivos antigos `PROMPT-TEXTOS-v1.md`, `PROMPT-TEXTOS-v2.md` e `PROMPT-PONTO-CEGO.md` foram removidos. O formato livre (texto único) tem prompt próprio em `lib/newsletter/prompt.js`.
- **Testes**: `tests/fixtures/gpt-saida-v26-014.txt` é o formato novo; `gpt-saida-legado-012/013.txt` garantem que o formato antigo continua entrando.


## 08/12/2026: desfecho, Radar Brasil/Mundo, "Para aplicar agora" (prompt v2.7)
- **"Fora de Série" virou "O desfecho do Ponto Cego"** e aparece dentro da história principal (depois do texto, antes da ideia-chave), no e-mail e no site. Chave interna `foraDeSerie` igual: nada muda no banco. O parser aceita "# DESFECHO DO PONTO CEGO" e o antigo "# FORA DE SÉRIE".
- **Radar é geográfico**: temas só Brasil ou Mundo, com pelo menos uma manchete do Brasil (prompt pede a Nota 1). Sem isso, não publica nem envia (edições já enviadas não são barradas). Tema "Brasil" novo em `lib/site.js` (página /tema/brasil).
- **"Para levar hoje" virou "Para aplicar agora"** (o parser aceita os dois).
- **Recado da IA** (ex.: "substitua a passagem... exigida pelo prompt"): apagado ao colar, com aviso; digitado no campo, bloqueia o envio (`isAiChatter` em `edition.js`).


## 08/12/2026: Citação do Dia (prompt v2.8)
- Campo `content.citacao` {frase, autor, fonte}; aparece entre o Espelho e o Ponto Cego (e-mail, site, aperitivo sem assinatura) e tem seção própria no painel.
- Citação preenchida exige autor e fonte com link. Sem citação, a edição sai normalmente (o painel só avisa ao colar), para não travar rascunhos e agendadas.
- Correção: citação colada sem cabeçalho ou grudada no Apoio não cai mais no Espelho; rascunho salvo assim é separado na leitura (`resgatarCitacao`).
