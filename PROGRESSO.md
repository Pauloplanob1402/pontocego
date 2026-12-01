# Ponto Cego — progresso do trabalho

Arquivo de retomada: se a conversa encerrar, mande este arquivo e o zip mais recente e continue daqui.

## Decisões (do Paulo)
- Site: www.ptcego.com.br. Hospedagem: GitHub + Vercel. E-mails: Brevo (EMAIL_PROVIDER=brevo).
- Única pessoa administradora por enquanto: Paulo Nascimento.
- Base: engenharia do SemMimimi (boletim-eliel), copiada só no que serve a uma newsletter gratuita.
- Entregas em zip a cada ~7 minutos de trabalho.

## Entrega 1 (feita)
- Projeto Next.js + Supabase + Brevo, criado a partir do boletim-eliel.
- Site público atual do Ponto Cego (home, arquivo, sobre, assinar) preservado em `public/site`, servido em `/`.
- Cadastro de leitores: `/api/subscribe` grava no Supabase, põe no Brevo e manda boas-vindas.
- Descadastro: `/api/unsubscribe` (link no rodapé de todo e-mail).
- Painel `/admin`: login, início (leitores, novos, envios, próximo envio), leitores, newsletters (editor completo com fotos), envios, administradores, esqueci/redefinir senha.
- Editor: correção das fotos coladas (erro 413) incluída.
- Envio via Brevo: teste, agora, agendado; cron diário recupera envios travados.
- Páginas públicas: `/edicoes/[id]` (edição compartilhável), termos de uso, privacidade, sitemap, robots.
- Visual do painel e do e-mail refeito com a paleta do Ponto Cego.
- Removido (era do SemMimimi): pagamentos, Mercado Pago, Pix, cupons, certificados, receitas/divisão, assinaturas, minha-conta, lembretes de pendentes, presentes.

## Entrega 2 (feita)
- `/api/editions`: lista pública das edições com status "enviada".
- Arquivo do site (`/#arquivo`) mostra "Edições enviadas" (cards que abrem `/edicoes/ID`) acima das pautas de exemplo do `data.js`.
- Sitemap inclui cada edição enviada.

## Entrega 3 (feita)
- Editor por seções em `/admin/newsletters/secoes` (Espelho do Dia, O Ângulo Morto, No Radar x3, Fora de Série, A Pausa).
- `lib/newsletter/sections.js` gera o HTML do e-mail no formato da edição 001 (negrito `**x**`, itálico `_x_`, `## ` subtítulo, `> ` citação).
- Salva em `newsletters.content_html` + `content_json` (reabre para editar). Botões: Salvar, Visualizar, Enviar teste, Agendar, Enviar agora.
- Lista de newsletters: "+ Nova edição (5 seções)" e "+ Texto livre"; cada edição abre no editor em que foi criada.
- **Rodar no Supabase:** `supabase/migration_002_content_json.sql` (quem já tinha rodado o schema antigo).
- Limite conhecido: se uma edição criada por seções for reaberta e salva no editor de texto livre, o `content_json` fica desatualizado.

## Próximas entregas (planejado)
4. Confirmação por e-mail (double opt-in) e métricas simples (aberturas/cliques do Brevo).
5. Polimento: textos legais com revisão, página 404, acessibilidade.

## Pendências de configuração (feitas pelo Paulo)
- Criar projeto no Supabase e rodar `supabase/schema.sql`; criar o usuário admin (bloco no fim do arquivo).
- Preencher as variáveis na Vercel (ver `.env.example`).
- Brevo: lista, chave de API, remetente `edicao@ptcego.com.br` verificado, DNS (SPF/DKIM/DMARC).
