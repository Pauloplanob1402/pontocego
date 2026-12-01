# CONTINUIDADE — Ponto Cego

> Projeto: newsletter diária editorial (estilo *The New York Times*) com edições selecionadas abertas no site.
> Stack: Next.js 14 (pages router) + Supabase + Brevo, deploy na Vercel. Site público em PT-BR, gratuito.
> Última atualização: Etapa 1 concluída (01/12/2026).

---

## 1. O que já foi feito (Etapa 1 — fundação visual, header e home)

### Arquivos alterados
| Arquivo | O que mudou |
|---|---|
| `styles/globals.css` | Tokens novos (fundo `#FDFCF9`, tinta `#141413`, **única cor de destaque = terracota `#B84A27`, só em botões**). `--navy` agora aponta para a cor da tinta (mantido só para não quebrar `admin.css`). Header novo, botões com área de toque maior, rodapé leve, caixa de assinatura mais leve e **bloco novo "ETAPA 1 — home editorial"** no fim do arquivo (`.hero`, `.hero-form`, `.today`, `.lista`, `.passos`). |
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

## 2. O que falta fazer

### Etapa 2 — Arquivo de edições no site (`/arquivo`, `/tema/[id]`)
- Redesenhar cartões (`EditionCard` em `components/EditionView.js`): máx. 2–3 linhas de resumo, tema, data, tempo de leitura.
- Filtro por tema (`Chips` em `pages/arquivo.js`) com visual leve e rolagem horizontal no mobile.
- Decidir/remover a página legada `pages/edicoes/index.js` (duplica `/arquivo` e lê uma tabela `newsletters` antiga).
- Estado vazio elegante quando não houver edições.

### Etapa 3 — Página de leitura da edição (`/edicoes/[numero]`)
- Reescrever `EditionView` com foco em leitura: coluna única estreita (~40rem), tipografia de ótima leitura, respiro.
- Hoje o layout é em 2 colunas (história + "No Radar" lateral): no mobile virar blocos curtos e escaneáveis; revisar Fora de Série e A Pausa.
- Barra de ações mais discreta (copiar ideia, WhatsApp, link), assinatura no fim (não 3 caixas repetidas), navegação edição anterior/próxima.

### Etapa 4 — Páginas de apoio e acabamento
- `/assinar`, `/sobre`, `/termos-de-uso`, `/privacidade`: aplicar o mesmo sistema visual e enxugar texto.
- `/confirmado` e `/404`.
- Rodapé: enxugar links.
- Revisar `public/og.png` / `og-image.png` com a nova identidade.
- Fontes: `_document.js` carrega Google Fonts por `<link>`; `lib/fonts.js` (next/font) existe mas não é usado. Escolher um só caminho (recomendado: `next/font`).

### Pendências técnicas conhecidas (já existiam antes da Etapa 1)
- Build emite avisos de import (`emailProvider`, `dispatchNewsletterNow`, `scheduleNewsletter`, `buildNewsletterEmailHtml/Text`) vindos de `pages/api/newsletter/*` (rotas legadas). Não bloqueiam o build, mas convém limpar ou apontar para `pages/api/admin/*`.
- `SubscribeForm.js` (com campo nome) não é usado pelas páginas atuais; usado só `SubscribeBox`.
- `/admin/login` retorna 500 localmente sem as variáveis do Supabase (esperado sem `.env`); testar com `.env` real.
- Linhas de `PROGRESSO.md` são do projeto base anterior; este arquivo é a referência atual.
- A home agora mostra um cartão da edição mais recente em vez da edição inteira; a leitura completa está em `/edicoes/[numero]` (até a Etapa 3 ainda usa o layout antigo, já com as cores novas).

---

## 3. Como continuar daqui

1. Descompacte o projeto, rode `npm install` e `npm run dev`. Sem `.env` o site usa a edição piloto (`data/edicao-001.json`); para usar o banco, copie `.env.example` para `.env.local` e preencha Supabase e Brevo.
2. Abra `/`, `/arquivo` e `/edicoes/001` em largura de 390px e de 1280px para ver o estado atual.
3. Leia `styles/globals.css` (tokens no topo; bloco "ETAPA 1" no fim), `components/SiteLayout.js`, `components/SubscribeBox.js` e `pages/index.js`.
4. Faça **uma etapa por vez** (2 → 3 → 4), rodando `npm run build` ao fim de cada uma. Não altere `pages/api/*`, `lib/*`, `pages/admin/*` nem `supabase/*` sem necessidade.

### Prompt pronto para colar em uma nova conversa (qualquer IA)

```
Você vai continuar o projeto "Ponto Cego": newsletter diária editorial estilo The New York Times, com edições selecionadas abertas no site. Stack: Next.js 14 (pages router), Supabase, Brevo, Vercel. Anexei o zip do projeto; leia primeiro CONTINUIDADE_PONTO_CEGO.md na raiz.

REGRAS: faça APENAS a etapa que eu indicar, sem fazer tudo de uma vez. Preserve 100% das rotas, estados, integrações (newsletter, e-mail/Brevo, banco/Supabase, filtros por tema, admin, cron) e funcionalidades existentes. Não altere pages/api, lib, pages/admin ou supabase sem necessidade. Ao final, atualize CONTINUIDADE_PONTO_CEGO.md (o que foi feito, o que falta, como continuar).

DIRETRIZES VISUAIS: editorial moderno, limpo, leve, minimalista e mobile-first (nunca cara de documento bruto ou muralha de texto). Respiro generoso, tipografia de ótima leitura, alto contraste, fundo claro, texto escuro e UMA única cor de destaque (terracota #B84A27) só no botão principal. No mobile: blocos curtos (resumos/cards de no máximo 2–3 linhas), títulos curtos, listas objetivas, zero explicação técnica sobre como o sistema ou e-mail funciona. Referências editoriais: inversão do óbvio e "ponto cego" (Levitt & Dubner, Tim Harford, Morgan Housel), escala histórica e sistemas (Harari, Jared Diamond, Charles C. Mann), cenas concretas e ideias que grudam (Chip & Dan Heath, Mary Roach, Michael Lewis, Kahneman).

ESTADO: a Etapa 1 (tokens visuais, header enxuto, home com hero + assinatura) está concluída.

AGORA FAÇA A ETAPA 2: redesenhar a seção de edições/arquivo no site (/arquivo e /tema/[id]): cartões com resumo de no máximo 2–3 linhas, filtro por tema leve (rolagem horizontal no mobile), estado vazio elegante, e resolver a página legada pages/edicoes/index.js. Rode npm run build ao final, confira em 390px e 1280px e atualize CONTINUIDADE_PONTO_CEGO.md. (Etapa 3 será a página de leitura da edição, /edicoes/[numero].)
```
