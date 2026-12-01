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
