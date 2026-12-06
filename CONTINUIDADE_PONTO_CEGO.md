# CONTINUIDADE — Ponto Cego

> Projeto: newsletter diária editorial (estilo *The New York Times*) com edições selecionadas abertas no site.
> Stack: Next.js 14 (pages router) + Supabase + Sender, deploy na Vercel. Site público em PT-BR, gratuito.
> Última atualização: Etapa 4 concluída (01/12/2026) — **todas as etapas do redesign estão feitas**. `next build` passou (ver "Verificado" da Etapa 4 e a ressalva sobre Google Fonts).

---

## 1. O que já foi feito (Etapa 1 — fundação visual, header e home)

### Arquivos alterados
| Arquivo | O que mudou |
|---|---|
| `styles/globals.css` | Tokens novos (fundo `#FDFCF9`, tinta `#141413`, **cor de destaque = terracota `#B84A27`** (botões, faixa da edição do dia, barras e etiquetas de título; `--terra-dk` para texto sobre fundo claro)). `--navy` agora aponta para a cor da tinta (mantido só para não quebrar `admin.css`). Header novo, botões com área de toque maior, rodapé leve, caixa de assinatura mais leve e **bloco novo "ETAPA 1 — home editorial"** no fim do arquivo (`.hero`, `.hero-form`, `.today`, `.lista`, `.passos`). |
| `components/SiteLayout.js` | Masthead gigante (data + logo + tagline + nav centralizada) substituído por **header fino e fixo**: logo à esquerda, nav (Hoje · Arquivo · Temas ▾ · Sobre) + botão **Assinar** à direita no desktop; no mobile, logo + Assinar + botão **Menu** que abre painel com links e temas em "pílulas". Fecha com Esc e ao trocar de rota. Removida a linha de data. SEO/OG/toast/contexto intactos. |
| `components/SubscribeBox.js` | Nova variante **`hero`** (1 campo de e-mail + botão, microlinha "Grátis · toda manhã · cancele quando quiser"). Mesmo endpoint `/api/subscribe`, mesmo honeypot `website`, mesma validação e mesmo estado `sub` compartilhado. Textos das outras variantes encurtados (removida a explicação sobre contatos/spam). |
| `pages/index.js` | Home reescrita: **hero** (título, 1 frase, formulário) → **"Leia agora"** (edição mais recente em cartão curto, resumo limitado a 3 linhas + 3 edições anteriores em lista) → **"Em cada edição"** (as 5 seções, 1 linha cada). Mantidos o redirecionamento de hashes antigos (`#edicao-001`, `#tema-x`, `#arquivo`...) e `getServerSideProps` com fallback da edição piloto. |
| `pages/_document.js` | `theme-color` ajustado para o novo fundo. |

### Decisões visuais
- Fundo claro quente, texto escuro de alto contraste, **uma só cor de destaque** (botão principal). Links, kickers e rótulos agora em tinta/cinza.
- Títulos em Playfair Display (serifa editorial), texto e UI em Inter; títulos curtos, listas objetivas, filetes finos como no jornal.
- Mobile-first: hero alinhado à esquerda no mobile e centralizado no desktop (≥820px); formulário empilhado no mobile e em linha ≥560px.
- Zero explicação técnica de e-mail/sistema nas telas de assinatura.

### O que está funcionando (verificado)
- `next build` OK. Servidor de produção local: `/`, `/arquivo`, `/edicoes/001`, `/assinar`, `/sobre`, `/tema/politica` → 200.
- `POST /api/subscribe`: e-mail inválido → 400 `email_invalido`; honeypot → 200 sem cadastrar.
- Screenshots conferidos em 390px (mobile, com menu aberto) e 1280px (desktop).
- **Nada foi alterado**: rotas, `pages/api/*`, `lib/*`, admin (`AdminLayout`, `admin.css`), cron, schema Supabase, Brevo, filtros por tema, `EditionView`.

---

## 1b. Etapa 2 — arquivo de edições (concluída)

### Arquivos alterados
| Arquivo | O que mudou |
|---|---|
| `components/EditionView.js` | `EditionCard` redesenhado: tema(s) + data + tempo de leitura, título, ponto cego limitado a 3 linhas, link "Ler a edição →". Sem caixas; só filetes finos. `EditionView` (página de leitura) **não foi tocado**. |
| `components/ArchiveParts.js` (novo) | `Chips` (filtro por tema), `EditionList` e `EmptyState`. `Chips` saiu de `pages/arquivo.js`. |
| `pages/arquivo.js`, `pages/tema/[id].js` | Usam os componentes novos; cabeçalho alinhado à esquerda no mobile; estado vazio com botão (arquivo: "Assinar grátis"; tema: "Ver todas as edições"). |
| `pages/edicoes/index.js` | **Removida** (página legada que lia a tabela antiga `newsletters`). |
| `next.config.js` | Redirect permanente `/edicoes` → `/arquivo` (`/edicoes/[numero]` continua igual). |
| `styles/globals.css` | Bloco "ETAPA 2" no fim (`.pagehead`, `.filtro`, `.chip`, `.ed-list`, `.ed-card`, `.vazio`); removidas as regras antigas `.cards`/`.card`/`.chips`. |

### Decisões
- Filtro por tema = links (cada tema mantém sua URL `/tema/[id]`), em pílulas; no mobile é uma linha com rolagem horizontal sem barra e o tema ativo é centralizado ao abrir; ≥820px as pílulas ficam centralizadas e quebram linha. Ativo marcado com `aria-current="page"` (antes era `aria-pressed` em link).
- Cartões são listas de filetes (como o resto da home), não grade de caixas.
- Atenção: `.pagehead` é compartilhado com `/assinar`, `/sobre`, `/404`, `/confirmado`, `/termos-de-uso` e `/privacidade`; agora fica à esquerda no mobile e centralizado ≥820px. Revisar na Etapa 4.

### Verificado
- `next build` OK (mesmos 8 avisos de import legados de `pages/api/newsletter/*`).
- `/arquivo`, `/tema/*` → 200; `/tema/xyz` → 404; `/edicoes` → 308 para `/arquivo`; `/edicoes/001` e `/assinar` → 200.
- Screenshots em 390px e 1280px (arquivo, tema, estado vazio), sem rolagem horizontal da página.
- Estado vazio testado com a edição piloto temporariamente limitada a um tema (arquivo restaurado depois).

---

## 1c. Etapa 3 — página de leitura (concluída)

### Arquivos alterados
| Arquivo | O que mudou |
|---|---|
| `components/EditionView.js` | `EditionView` reescrito em **coluna única** (`--read` = 40rem), tudo dentro de `<article class="leitura">`. Ordem: meta (nº · data · min · selo piloto) → Espelho do Dia → Ângulo Morto (título, dek, corpo, citação, ideia-chave com ações, "Para levar hoje", fontes) → No Radar → Fora de Série → A Pausa → **uma única** assinatura (`SubscribeBox variant="hero"`) → navegação anterior/próxima + "Ver todas as edições". Novas props opcionais: `prev` e `next` (`{id,title,date}` ou `null`). `EditionCard` e helpers (`longDate`, `shortDate`, `temaNome`) intactos. |
| `pages/edicoes/[numero].js` | `getServerSideProps` calcula `prev` (mais antiga) e `next` (mais nova) a partir de `getPublished()` e passa ao componente. Rota, 404 e cache iguais. |
| `styles/globals.css` | Removidas as regras antigas de leitura (`.edhead .espelho .cols .story .byline .body .pull .key .take .src .radar .note .fora .pausa .rec .reply`, usadas só por `EditionView`). Novo bloco "ETAPA 3" no fim (classes `.leitura`, `.lt-*`). |

### Decisões
- No Radar deixou de ser coluna lateral: 3 blocos empilhados (tema, título, texto e "Ponto cego" com filete à esquerda).
- Fora de Série sem faixa cinza: número grande + legenda na mesma linha, depois título, texto, "conversa" em negrito e fonte.
- A Pausa alinhada à esquerda; indicação com filete; botão "Responder esta edição" mantido.
- Ações discretas (links de texto com área de toque de 2,6rem): ideia-chave → Copiar ideia · WhatsApp · Copiar link; citação → Copiar trecho · WhatsApp. Mesmas funções de antes.
- Assinatura única no fim usa a variante `hero` (1 campo + botão), sem caixas repetidas.
- Navegação: "← Edição anterior" (mais antiga) à esquerda e "Próxima edição →" à direita ≥560px, empilhadas no mobile. Some se não houver vizinha.

### Verificado
- Sintaxe dos dois arquivos JSX/JS conferida; componente renderizado com a edição piloto em HTML estático e capturado em 390px e 1280px: sem rolagem horizontal; nav com as duas vizinhas, só uma ou nenhuma.
- **Não verificado:** `next build` e navegação real (sem rede para instalar dependências). Rode `npm install && npm run build` e abra `/edicoes/001`.

## 1d. Etapa 4 — páginas de apoio e acabamento (concluída)

### Arquivos alterados
| Arquivo | O que mudou |
|---|---|
| `pages/assinar.js` | h1 curto + 1 frase, formulário `SubscribeBox variant="hero"` e lista "Em cada edição" (`.passos`, igual à home). Removida a caixa `final` e o link redundante. |
| `pages/sobre.js` | Texto enxugado (~metade): abertura, Por que o nome, Como escrevemos (5 linhas), Compromisso com a verdade, Contato. Removidos o parágrafo de inspirações e a lista de seções (já está na home e em /assinar). Assinatura `hero` no fim. |
| `pages/termos-de-uso.js`, `pages/privacidade.js` | Mesmo conteúdo jurídico, frases mais curtas, sem kicker "Legal", títulos de seção menores. A cláusula "Mensagens que você nos envia" (respostas podem ser citadas pelo primeiro nome) veio da página duplicada e agora está em `/privacidade`. |
| `pages/politica-de-privacidade.js` | **Removida** (duplicata sem estilo). `next.config.js` redireciona `/politica-de-privacidade` → `/privacidade` (308). |
| `pages/confirmado.js`, `pages/404.js` | Sem kicker; título + 1 frase + 1 botão (classe `.acao`). |
| `components/SiteLayout.js` | Rodapé: logo + 3 links (Arquivo · Sobre · Assinar) e linha base (© · Termos · Privacidade · e-mail). Removidos tagline e domínio repetido. |
| `lib/fonts.js`, `pages/_app.js`, `pages/_document.js`, `styles/globals.css` | **Fontes: um só caminho (`next/font`).** `_app.js` expõe `--font-display`/`--font-body` em `:root` (via `<style jsx global>`); `--serif`/`--sans` usam essas variáveis com fallback. Removidos os `<link>` do Google Fonts de `_document.js` e a IBM Plex Mono (não era usada). Playfair agora inclui itálico (usado na citação da leitura). |
| `public/og.png`, `public/og-image.png` | Regeneradas (1200×630): fundo `#FDFCF9`, tinta `#141413`, Playfair, selo terracota com o domínio. Os dois arquivos são idênticos (o código usa `/og.png`). |
| `styles/globals.css` | Bloco "ETAPA 4" no fim: `.pagehead.esq`, `.acao`, `.apoio-form`, `.about.texto`, `.home-sec.estreita`, rodapé enxuto. |

### Decisões
- `.pagehead` continua centralizado ≥820px em /assinar, /confirmado e /404; páginas de texto corrido (sobre, termos, privacidade) usam `.pagehead.esq` (sempre à esquerda, na largura de leitura de 40rem) para alinhar com o texto.
- Nenhuma página de apoio tem mais as etiquetas em caixa-alta acima do título (exceto os rótulos de seção `.kicker` já usados na home).
- Não foram tocados `pages/api/*`, `lib/*` (exceto `lib/fonts.js`), `pages/admin/*`, `supabase/*`, `EditionView`.

### Verificado
- `next build` OK (mesmos avisos de import legados de `pages/api/newsletter/*`).
- Rotas: `/assinar`, `/sobre`, `/termos-de-uso`, `/privacidade`, `/confirmado`, `/confirmado?erro=1`, `/arquivo`, `/edicoes/001` → 200; rota inexistente → 404; `/politica-de-privacidade` e `/edicoes` → 308.
- Capturas em 390px e 1280px de assinar, sobre, privacidade, confirmado (erro) e 404: sem rolagem horizontal. O HTML final não referencia mais `fonts.googleapis.com`.
- **Ressalva:** o sandbox onde a etapa foi feita não alcança o Google Fonts, então o build foi validado com `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` (respostas simuladas do próprio Next) e as capturas mostram a fonte de reserva (Georgia) no lugar da Playfair. Na Vercel/máquina com internet o `next/font` baixa as fontes reais. **Confira Playfair e Inter reais no primeiro deploy.**

## 2. O que falta fazer

Nada pendente do redesign. Sugestões para depois (opcionais):
- Rodar `npm run build` e abrir as telas em 390px/1280px numa máquina com internet (fontes reais).
- Testar `/admin/*` com `.env` real: o admin herda `--serif`/`--sans`, então a troca de fontes também o afeta (só o carregamento mudou, não os estilos).

### Pendências técnicas (atualizado em 05/12/2026)
- **Resolvido:** avisos de import do build (rotas legadas `pages/api/newsletter/*` removidas) e `SubscribeForm.js` (removido). Ver "Atualização 04/12/2026".
- Rodar `npm run build` e abrir as telas em 390px/1280px numa máquina com internet (fontes reais). Nunca foi rodado nos ajustes de 04 e 05/12.
- Testar `/admin/*` e o muro de cadastro com `.env` real (`/admin/login` retorna 500 local sem as variáveis do Supabase).
- `SubscribeBox` variante `compact` e `final` podem ser enxugadas se nenhuma página as usar.
- Freio dos e-mails de "link de acesso" (`lib/throttle.js`) é em memória por instância; se houver abuso, mover para uma tabela do Supabase.
- Revisar Termos e Política de Privacidade (inclui os cookies `pc_leitor`/`pc_ok`).
- `PROGRESSO.md` tem histórico do projeto base; o bloco "Estado atual" no topo é a referência.
- A home e o arquivo mostram só cartões; a leitura está em `/edicoes/[numero]`, que agora vem cortada para quem não assina.

---

## 3. Como continuar daqui

1. Descompacte o projeto, rode `npm install` e `npm run dev`. Sem `.env` o site usa a edição piloto (`data/edicao-001.json`); para usar o banco, copie `.env.example` para `.env.local` e preencha Supabase e Brevo.
2. Abra `/`, `/arquivo`, `/tema/politica` e `/edicoes/001` em largura de 390px e de 1280px para ver o estado atual.
3. Leia `styles/globals.css` (tokens no topo; bloco "ETAPA 1" no fim), `components/SiteLayout.js`, `components/SubscribeBox.js` e `pages/index.js`.
4. Redesign concluído; qualquer ajuste novo, rode `npm run build` ao fim. Não altere `pages/api/*`, `lib/*`, `pages/admin/*` nem `supabase/*` sem necessidade.

### Prompt pronto para colar em uma nova conversa (qualquer IA)

```
Você vai continuar o projeto "Ponto Cego": newsletter diária editorial estilo The New York Times, com edições selecionadas abertas no site. Stack: Next.js 14 (pages router), Supabase, Brevo, Vercel. Anexei o zip do projeto; leia primeiro CONTINUIDADE_PONTO_CEGO.md na raiz.

REGRAS: faça APENAS a etapa que eu indicar, sem fazer tudo de uma vez. Preserve 100% das rotas, estados, integrações (newsletter, e-mail/Brevo, banco/Supabase, filtros por tema, admin, cron) e funcionalidades existentes. Não altere pages/api, lib, pages/admin ou supabase sem necessidade. Ao final, atualize CONTINUIDADE_PONTO_CEGO.md (o que foi feito, o que falta, como continuar).

DIRETRIZES VISUAIS: editorial moderno, limpo, leve, minimalista e mobile-first (nunca cara de documento bruto ou muralha de texto). Respiro generoso, tipografia de ótima leitura, alto contraste, fundo claro, texto escuro e UMA única cor de destaque (terracota #B84A27) só no botão principal. No mobile: blocos curtos (resumos/cards de no máximo 2–3 linhas), títulos curtos, listas objetivas, zero explicação técnica sobre como o sistema ou e-mail funciona. Referências editoriais: inversão do óbvio e "ponto cego" (Levitt & Dubner, Tim Harford, Morgan Housel), escala histórica e sistemas (Harari, Jared Diamond, Charles C. Mann), cenas concretas e ideias que grudam (Chip & Dan Heath, Mary Roach, Michael Lewis, Kahneman).

ESTADO: as Etapas 1 (tokens, header, home), 2 (arquivo e temas) 3 (página de leitura da edição em coluna única, prev/next) e 4 (páginas de apoio, rodapé, OG, fontes via next/font) estão concluídas.

AS ETAPAS 1 A 4 ESTÃO CONCLUÍDAS. (O texto abaixo é histórico da Etapa 4; só reutilize se precisar refazê-la.) ETAPA 4: páginas de apoio e acabamento. Aplique o mesmo sistema visual e enxugue o texto em /assinar, /sobre, /termos-de-uso e /privacidade; revise /confirmado e /404; enxugue o rodapé; revise public/og.png e og-image.png com a nova identidade; unifique as fontes em um só caminho (recomendado next/font, hoje _document.js usa <link> do Google Fonts). Lembre que .pagehead é compartilhado por essas páginas. Rode npm run build ao final, confira em 390px e 1280px e atualize CONTINUIDADE_PONTO_CEGO.md. 
```


## Atualização 04/12/2026 — limpeza e desempenho (lê isto antes de mexer)
- **Removido** (sem uso; o menu do painel nunca apontou para eles): `pages/admin/newsletters/*`, `pages/api/newsletter/*`, `pages/api/cron/newsletters.js`, `public/site/`, `public/og-image.png` (duplicata de `og.png`), `components/SubscribeForm.js`, `lib/sender/client.js`, `lib/statusLabels.js`, `lib/newsletter/{readingTime,render,sections}.js`. Os avisos de import do build sumiram junto. A tabela antiga `newsletters` continua no banco; só não há mais tela para ela.
- **Fontes** (`lib/fonts.js`): variáveis, sem lista de pesos. 8 arquivos de fonte viraram 3.
- **CSS do painel**: `styles/admin.css` virou `styles/adminStyles.js` (string) e é injetado por `components/AdminStyles.js` só em `/admin/*` (AdminLayout, login, esqueci-senha, redefinir-senha). Páginas públicas não carregam mais esse CSS. Se criar uma tela nova de admin FORA do AdminLayout, inclua `<AdminStyles />`.
- **Banco**: `/edicoes/[numero]` lê só a edição e as duas vizinhas (`getEditionPage`); a home lê só 4 (`getPublished({limit:4})`); antes cada visita baixava todas as edições com o texto completo.
- **SEO/compartilhamento**: og:image com dimensões, Twitter title/description/image, JSON-LD `Article` e `article:published_time` nas edições, `/feed.xml` (RSS: título, ponto cego e link), `pages/500.js` amigável, cache de 1 dia para `favicon.svg` e `og.png`, sem `X-Powered-By`.
- **CSS**: títulos em destaque reescritos nas regras base (sem bloco de sobreposição); hover só em dispositivos com mouse; `prefers-reduced-motion`; alvos de toque de 44 px; `scroll-padding-top` por causa do header fixo; `content-visibility` nos cartões do arquivo; `text-wrap: balance/pretty`.
- **Como foi verificado aqui** (sem rodar `next build`, que precisa de rede): verificação de sintaxe de todos os JS/JSX com `tsc`, grafo de imports sem nenhum quebrado nem arquivo órfão, e teste da montagem do e-mail. Rode `npm run build` no primeiro deploy.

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
