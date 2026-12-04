# PROGRESSO — Ponto Cego (app Next.js + Supabase + Brevo)
Base: cópia da engenharia do projeto Sem Mimimi/Pavinatto. Admin único: Paulo Nascimento.
Decisão: Ponto Cego é GRATUITO (newsletter diária). Pagamentos/Pix/cupom/presente/certificado/receitas/depoimentos/doação removidos.

## Feito
- [x] Cópia da base para /home/claude/ponto-cego-app

## Fazer (marque ao concluir)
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
