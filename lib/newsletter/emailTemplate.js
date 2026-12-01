// Monta o HTML final do e-mail a partir do conteúdo criado no editor do admin.
// Regras (clientes de e-mail não são navegadores): sem <script>, sem CSS externo,
// layout em tabelas, tudo inline, imagens sempre em HTTPS, link de descadastro em toda edição (LGPD).

const C = {
  paper: '#F9F7F2',
  paper2: '#F0ECE1',
  ink: '#141413',
  ink2: '#57554E',
  navy: '#1E3A5F',
  terra: '#B84A27',
  rule: '#DCD6C8',
};
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Helvetica, Arial, sans-serif";
const SITE = () => (process.env.APP_URL || 'https://www.ptcego.com.br').replace(/\/$/, '');
const DOMINIO = 'ptcego.com.br';
const FROM_FALLBACK = 'edicao@ptcego.com.br';

function escapeHtml(str = '') {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttr(str = '') {
  return String(str).replace(/"/g, '&quot;');
}

/** Cabeçalho de marca: "Ponto Cego" por extenso, filete duplo embaixo. */
function brandHeaderRow(rightText = '') {
  return `<tr>
    <td align="center" style="padding:6px 4px 16px; border-bottom:3px double ${C.ink};">
      <a href="${escapeAttr(SITE())}" style="font-family:${SERIF}; font-weight:900; font-size:38px; line-height:1; letter-spacing:-.5px; color:${C.ink}; text-decoration:none;">Ponto Cego</a>
      ${rightText ? `<div style="font-family:${SANS}; font-size:12px; color:${C.ink2}; margin-top:8px;">${rightText}</div>` : ''}
    </td>
  </tr>`;
}

function footerRow(unsubscribeUrl) {
  return `<tr>
    <td style="padding:22px 4px 24px; border-top:3px double ${C.ink}; font-family:${SANS}; font-size:12px; line-height:1.7; color:${C.ink2};">
      <span style="font-family:${SERIF}; font-weight:700; font-size:15px; color:${C.ink};">Ponto Cego</span> · ${DOMINIO}<br>
      Você está recebendo este e-mail porque assinou a newsletter Ponto Cego.<br>
      ${unsubscribeUrl ? `<a href="${escapeAttr(unsubscribeUrl)}" style="color:${C.ink2};">Cancelar inscrição</a> &nbsp;·&nbsp; ` : ''}<a href="${escapeAttr(SITE())}" style="color:${C.ink2};">${DOMINIO}</a> &nbsp;·&nbsp; <a href="mailto:oi@ptcego.com.br" style="color:${C.ink2};">oi@ptcego.com.br</a>
    </td>
  </tr>`;
}

// Imagens do corpo: largura fixa de 592px (miolo do e-mail de 600px) para o Outlook não alargar o e-mail.
const CONTENT_IMG_WIDTH = 592;
function constrainContentImages(html) {
  return String(html || '').replace(/<img\b[^>]*>/gi, (tag) => {
    const src = tag.match(/\bsrc\s*=\s*("([^"]*)"|'([^']*)')/i);
    if (!src) return tag;
    const alt = tag.match(/\balt\s*=\s*("([^"]*)"|'([^']*)')/i);
    const srcValue = src[2] !== undefined ? src[2] : src[3];
    const altValue = alt ? (alt[2] !== undefined ? alt[2] : alt[3]) : '';
    return `<img src="${srcValue}" alt="${altValue}" width="${CONTENT_IMG_WIDTH}" style="display:block; width:100%; max-width:${CONTENT_IMG_WIDTH}px; height:auto; border:0; margin:16px 0;">`;
  });
}

/**
 * @param {object} p
 * @param {string} p.title           Título (H1 no topo)
 * @param {string} p.preheader       Texto de prévia na caixa de entrada
 * @param {string} [p.heroImageUrl]  Imagem principal (https)
 * @param {string} p.bodyHtml        HTML do editor
 * @param {number} [p.readingMinutes]
 * @param {string} [p.whyItMatters]  1 tópico por linha (bloco "O ponto cego")
 * @param {string} [p.audioUrl]
 * @param {string} [p.shareUrl]
 * @param {object} [p.ratingLinks]   { excelente, boa, pode_melhorar }
 * @param {string} p.unsubscribeUrl
 */
export function buildNewsletterEmailHtml({ title, preheader, heroImageUrl, bodyHtml, readingMinutes, whyItMatters, audioUrl, shareUrl, ratingLinks, unsubscribeUrl }) {
  const whyHtml = buildWhyItMattersBlock(whyItMatters);
  const audioHtml = audioUrl && shareUrl ? buildAudioBlock(`${shareUrl}#ouvir`) : '';
  const shareHtml = buildShareBlock({ title, shareUrl });
  const ratingHtml = buildRatingBlock(ratingLinks);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="x-apple-disable-message-reformatting">
<title>${escapeHtml(title || 'Ponto Cego')}</title>
<style>
img{max-width:100%; height:auto; border:0;} table{border-collapse:collapse;}
.nl-body a{color:${C.navy};}
.nl-body h2{font-family:${SERIF}; font-weight:bold; font-size:24px; line-height:1.2; color:${C.ink}; margin:30px 0 10px;}
.nl-body h3{font-family:${SERIF}; font-weight:bold; font-size:19px; line-height:1.25; color:${C.ink}; margin:24px 0 8px;}
.nl-body p{margin:0 0 16px;}
.nl-body blockquote{margin:22px 0; padding:4px 0 4px 18px; border-left:4px solid ${C.navy}; font-family:${SERIF}; font-style:italic; font-size:21px; line-height:1.35; color:${C.ink};}
.nl-body li{margin-bottom:6px;}
</style>
</head>
<body style="margin:0; padding:0; background:${C.paper}; font-family:${SANS};">
  <div style="display:none; max-height:0; overflow:hidden; opacity:0;">${escapeHtml(preheader || '')}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="table-layout:fixed; max-width:600px; width:100%; background:${C.paper};">

          ${brandHeaderRow(readingMinutes ? `${readingMinutes} min de leitura` : '')}

          ${heroImageUrl ? `<tr><td style="padding:22px 0 0;"><img src="${escapeAttr(heroImageUrl)}" alt="" width="600" style="width:100%; max-width:600px; height:auto; display:block; border:0;"></td></tr>` : ''}

          <tr>
            <td style="padding:28px 4px 14px;">
              <h1 style="margin:0; font-family:${SERIF}; font-weight:bold; font-size:30px; line-height:1.15; color:${C.ink};">${escapeHtml(title || '')}</h1>
            </td>
          </tr>

          ${audioHtml}
          ${whyHtml}

          <tr>
            <td class="nl-body" style="padding:8px 4px 32px; font-family:${SANS}; font-size:16px; line-height:1.7; color:${C.ink}; word-wrap:break-word; overflow-wrap:break-word;">
              ${constrainContentImages(bodyHtml)}
            </td>
          </tr>

          ${ratingHtml}
          ${shareHtml}
          ${footerRow(unsubscribeUrl)}

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildAudioBlock(listenUrl) {
  return `<tr><td style="padding:0 4px 18px;"><a href="${escapeAttr(listenUrl)}" style="display:inline-block; font-family:${SANS}; font-size:14px; font-weight:bold; color:${C.navy}; text-decoration:none; border:1px solid ${C.navy}; padding:10px 18px; border-radius:2px;">Ouvir esta edição</a></td></tr>`;
}

/** Bloco de destaque no topo (o resumo "O ponto cego"): 1 tópico por linha. */
function buildWhyItMattersBlock(whyItMatters) {
  const lines = (whyItMatters || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return '';
  const items = lines.map((line) => `<li style="margin:0 0 8px; padding-left:4px;">${escapeHtml(line)}</li>`).join('');
  return `<tr>
    <td style="padding:0 4px 22px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper2}; border-left:5px solid ${C.terra};">
        <tr><td style="padding:16px 18px;">
          <div style="font-family:${SANS}; font-weight:bold; font-size:11px; letter-spacing:1.4px; text-transform:uppercase; color:${C.terra}; margin-bottom:10px;">O ponto cego</div>
          <ul style="margin:0; padding-left:18px; font-family:${SANS}; font-size:15px; line-height:1.55; color:${C.ink};">${items}</ul>
        </td></tr>
      </table>
    </td>
  </tr>`;
}

function buildShareBlock({ title, shareUrl }) {
  if (!shareUrl) return '';
  const shareText = `Leia no Ponto Cego (${DOMINIO}): ${title || ''}. ${shareUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
  const mailUrl = `mailto:?subject=${encodeURIComponent(title || 'Ponto Cego')}&body=${encodeURIComponent(shareText)}`;
  const linkStyle = `display:inline-block; margin:0 6px 10px 0; font-family:${SANS}; font-size:12px; font-weight:bold; color:${C.navy}; text-decoration:none; border:1px solid ${C.navy}; padding:8px 14px; border-radius:2px;`;
  return `<tr>
    <td style="padding:6px 4px 22px; text-align:center; border-top:1px solid ${C.rule};">
      <div style="font-family:${SANS}; font-size:11px; letter-spacing:1.2px; text-transform:uppercase; color:${C.ink2}; margin:18px 0 12px; font-weight:bold;">Gostou? Mande para alguém</div>
      <a href="${escapeAttr(whatsappUrl)}" style="${linkStyle}">WhatsApp</a>
      <a href="${escapeAttr(xUrl)}" style="${linkStyle}">X</a>
      <a href="${escapeAttr(mailUrl)}" style="${linkStyle}">E-mail</a>
      <div style="font-family:${SANS}; font-size:12px; color:${C.ink2}; margin-top:6px;">${DOMINIO}</div>
    </td>
  </tr>`;
}

function buildRatingBlock(ratingLinks) {
  if (!ratingLinks?.excelente) return '';
  const linkStyle = `display:inline-block; margin:0 4px 10px; font-family:${SANS}; font-size:13px; font-weight:bold; color:${C.ink}; text-decoration:none; background:${C.paper2}; border:1px solid ${C.rule}; padding:9px 14px; border-radius:2px;`;
  return `<tr>
    <td style="padding:10px 4px 18px; text-align:center; border-top:1px solid ${C.rule};">
      <div style="font-family:${SANS}; font-size:13px; color:${C.ink2}; margin:18px 0 10px;">O que achou da edição de hoje?</div>
      <a href="${escapeAttr(ratingLinks.excelente)}" style="${linkStyle}">Excelente</a>
      <a href="${escapeAttr(ratingLinks.boa)}" style="${linkStyle}">Boa</a>
      <a href="${escapeAttr(ratingLinks.pode_melhorar)}" style="${linkStyle}">Pode melhorar</a>
    </td>
  </tr>`;
}

/** Versão texto simples (fallback). */
export function buildNewsletterEmailText({ title, bodyHtml, unsubscribeUrl }) {
  const plain = (bodyHtml || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return `${title || ''}\n\n${plain}\n\n---\nPonto Cego · ${DOMINIO}\nCancelar inscrição: ${unsubscribeUrl || ''}`;
}

/** Dica para tirar o remetente do spam (vai na boas-vindas). */
function spamTipRow() {
  const fromEmail = process.env.BREVO_FROM_EMAIL || FROM_FALLBACK;
  return `<tr>
    <td style="padding:0 4px 26px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper2}; border-left:5px solid ${C.navy};">
        <tr><td style="padding:16px 18px; font-family:${SANS}; font-size:14px; line-height:1.65; color:${C.ink};">
          <strong style="font-size:11px; letter-spacing:1.2px; text-transform:uppercase; color:${C.navy};">Para não perder nenhuma edição</strong><br>
          1. Olhe o <strong>spam</strong> e as abas <strong>Promoções</strong> e <strong>Atualizações</strong>. Se este e-mail estiver em uma delas, marque <strong>&quot;Não é spam&quot;</strong> ou arraste para a <strong>Caixa de entrada</strong>.<br>
          2. Adicione <strong>${escapeHtml(fromEmail)}</strong> aos seus contatos.<br>
          3. Responda este e-mail com um oi. Isso avisa o seu provedor de que você quer receber.
        </td></tr>
      </table>
    </td>
  </tr>`;
}

/** E-mail de boas-vindas, enviado logo após o cadastro (pages/api/subscribe.js). */
export function buildWelcomeEmailHtml({ nome }) {
  const primeiroNome = (nome || '').trim().split(' ')[0] || '';
  const saudacao = primeiroNome ? `Olá, ${escapeHtml(primeiroNome)}.` : 'Olá.';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Bem-vindo ao Ponto Cego</title></head>
<body style="margin:0; padding:0; background:${C.paper}; font-family:${SANS};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%; background:${C.paper};">
          ${brandHeaderRow()}
          <tr><td style="padding:28px 4px 12px;"><h1 style="margin:0; font-family:${SERIF}; font-weight:bold; font-size:28px; line-height:1.15; color:${C.ink};">Você entrou. Bem-vindo ao Ponto Cego.</h1></td></tr>
          <tr>
            <td style="padding:8px 4px 24px; font-size:16px; line-height:1.7; color:${C.ink};">
              <p style="margin:0 0 14px;">${saudacao}</p>
              <p style="margin:0 0 14px;">A partir de amanhã, uma edição por dia chega na sua caixa de entrada, de manhã: um gancho, uma história principal, notas curtas, um dado inesperado e uma pausa para pensar.</p>
              <p style="margin:0 0 14px;">Tem uma coisa que ajuda muito: <strong>responda este e-mail</strong> contando o que te trouxe até aqui. Nós lemos. E, na prática, isso também ajuda as próximas edições a não caírem no spam.</p>
              <p style="margin:0;">Até a próxima edição.</p>
            </td>
          </tr>
          ${spamTipRow()}
          ${footerRow('')}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
