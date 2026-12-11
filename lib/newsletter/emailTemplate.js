// Gera o HTML do e-mail de uma edição (tabelas + estilos inline, para funcionar em Gmail/Outlook).
// Baseado em tools/gerar-email.js da versão estática.
import { tokenTag, unsubTag, nomeTag } from "../email/mergeTags";
import { firstName, saudacaoEmail } from "../names";
import { waUrl, quoteShareText } from "../share";
import { normalizeContent, readMinOf } from "./edition";
import { unmark } from "./teaser";
import { sanitizeHtml, sourceToHtml } from "./html";
import { site, remetenteEmail } from "../site";

const esc = (t) => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const C = { paper: "#F9F7F2", paper2: "#F0ECE1", ink: "#141413", ink2: "#57554E", navy: "#1E3A5F", terra: "#B84A27", rule: "#DCD6C8" };
const serif = "Georgia,'Times New Roman',serif";
const sans = "Helvetica,Arial,sans-serif";


/** Texto corrido do Radar -> HTML; qualquer URL solta no meio do texto vira link clicável. */
function radarTextHtml(text, linkStyle) {
  return esc(String(text == null ? "" : text).trim()).replace(/(https?:\/\/[^\s<]+[^\s<).,;:!?])/g, (u) => `<a href="${u.replace(/&amp;/g, "&")}" style="${linkStyle}">${u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>`);
}
/** Fontes de uma nota do Radar: linha própria, cada fonte com o nome clicável. */
function radarFontesHtml(fontes, linkStyle) {
  const l = (fontes || []).map((x) => sourceToHtml(x, linkStyle, { search: false })).filter(Boolean);
  return l.length ? `<p style="font:12px/1.6 ${sans};color:${C.ink2};margin:8px 0 0">Fontes: ${l.join(" &middot; ")}</p>` : "";
}

function appUrl() { return (process.env.APP_URL || site.url).replace(/\/$/, ""); }

// ---------------------------------------------------------------------------
// Nome do leitor no e-mail. Na campanha, o provedor troca a variável pelo primeiro nome de cada leitor
// (leitor sem nome entra no provedor como "leitor"). No convite por indicação, o nome da pessoa vai direto no texto.
// ---------------------------------------------------------------------------
function readerNome(opts) {
  if (opts.courtesy) return esc(firstName(opts.courtesy.friendNome) || "leitor");
  if (opts.test) return "leitor";
  return nomeTag(opts.provider);
}
/** Link "Ler no site"/"Ver no navegador". Para o assinante passa por /api/entrar: confere o token, grava o acesso e
 *  abre a edição COMPLETA no site (o muro de cadastro só aparece para quem não é da lista). Leva ?n=Nome para o site
 *  chamar o leitor pelo nome. NUNCA usar nos links de compartilhar: o token é pessoal. */
function readUrl(link, opts) {
  if (opts.test) return link;
  if (opts.courtesy) { const n = firstName(opts.courtesy.friendNome); return n ? `${link}?n=${encodeURIComponent(n)}` : link; }
  let origem = "", caminho = "";
  try { const u = new URL(link); origem = u.origin; caminho = u.pathname; } catch (_) { return `${link}?n=${nomeTag(opts.provider)}`; }
  return `${origem}/api/entrar?t=${tokenTag(opts.provider)}&n=${nomeTag(opts.provider)}&next=${encodeURIComponent(caminho)}`;
}
/** Link "Ouvir esta edição": o mesmo caminho do "Ler no site", com ?ouvir=1 para a página abrir com a chavinha de
 *  áudio em destaque. O player não funciona dentro do e-mail; a voz é a do aparelho do leitor, no site. */
function listenUrl(link, opts) {
  const u = readUrl(link, opts);
  return `${u}${u.includes("?") ? "&" : "?"}ouvir=1`;
}
function listenRow(link, opts, pad, color) {
  return `<tr><td align="center" style="padding:${pad};font:700 13px ${sans}"><a href="${listenUrl(link, opts)}" style="color:${color};text-decoration:underline">🎧 Ouvir esta edição</a></td></tr>`;
}
function greetRow(opts, min, pad) {
  // A saudação segue o horário de Brasília em que o e-mail é montado (= o do envio). Cortesia de indicação usa "Olá".
  const g = saudacaoEmail(min);
  const oi = opts.courtesy ? "Olá" : g.oi;
  const apoio = opts.courtesy ? `Esta leitura leva ${min} min. Pegue o café.` : g.apoio;
  return `<tr><td style="padding:${pad}"><div style="font:700 25px/1.25 ${serif};color:${C.ink}">${oi}, ${readerNome(opts)}.${opts.courtesy ? "" : " " + g.emoji}</div><div style="font:15px/1.6 ${sans};color:${C.ink2};margin-top:6px">${apoio}</div></td></tr>`;
}
function signoffRow(opts, pad) {
  if (opts.courtesy) return "";
  return `<tr><td style="padding:${pad}"><p style="font:italic 19px/1.5 ${serif};color:${C.ink};margin:0 0 4px">Até a próxima, ${readerNome(opts)}.</p><p style="font:13px/1.6 ${sans};color:${C.ink2};margin:0">Um ponto cego a menos. &mdash; Equipe ${esc(site.nome)}</p></td></tr>`;
}
/** Bloco "Gostou?": só o botão de responder. Responder é o sinal que mais ajuda o Gmail a confiar no remetente.
 *  (O botão de WhatsApp fica na "ideia que fica": um único link de wa.me por e-mail.) */
function shareRow({ replyHref, pad }) {
  return `<tr><td style="padding:${pad}"><div style="font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.ink};margin-bottom:12px">Gostou? Me conte numa frase</div>
<a href="${replyHref}" style="display:inline-block;border:1px solid ${C.ink};color:${C.ink};font:700 14px ${sans};text-decoration:none;padding:11px 22px;border-radius:2px;margin:0 0 8px">Responder esta edição</a></td></tr>`;
}

/** Aviso discreto no topo: "caiu no spam? marque Não é spam e salve o remetente". Desligue com EMAIL_AVISO_SPAM=0. */
function spamNoticeRow(opts, pad) {
  if (opts.courtesy || process.env.EMAIL_AVISO_SPAM === "0") return "";
  return `<tr><td style="padding:${pad}"><div style="font:13px/1.55 ${sans};color:${C.ink2};background:${C.paper2};border-left:3px solid ${C.rule};padding:10px 14px">Não recebeu na caixa de entrada? Veja o <b>Spam</b> ou <b>Promoções</b>, clique em <b>&ldquo;Não é spam&rdquo;</b> e salve <b>${esc(remetenteEmail())}</b> nos seus contatos.</div></td></tr>`;
}

/**
 * @param row   linha de `editions` (number, edition_date, content)
 * @param opts  { test: true } troca os merge tags do provedor por valores neutros (e-mail de teste não passa pela lista)
 *              { courtesy: { referrerNome, anonymous, joinUrl, optOutUrl } } convite enviado por um leitor a alguém: mostra quem lembrou
 *              (ou o mistério), troca a enquete pelo convite para entrar e não usa merge tags (o amigo não está na lista)
 */
export function buildEditionEmailHtml(row, opts = {}) {
  const e = unmark(normalizeContent(row.content)); // o marcador [corte] é só do site: no e-mail o texto vai inteiro
  if (e.format === "livre") return buildLivreEmailHtml(row, e, opts);
  const base = appUrl();
  const a = e.angulo, f = e.foraDeSerie, p = e.pausa, i = p.indicacao;
  const date = new Date(String(row.edition_date).slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const link = `${base}/edicoes/${row.number}`;
  const token = opts.test ? "teste" : tokenTag(opts.provider);
  const unsub = opts.test ? `${base}/` : unsubTag(opts.provider);
  const lerUrl = readUrl(link, opts);

  const kicker = (t) => `<div style="font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.navy};margin-bottom:8px">${esc(t)}</div>`;
  const rule = `<tr><td style="padding:0 32px"><div style="border-top:1px solid ${C.rule};height:1px;line-height:1px">&nbsp;</div></td></tr>`;
  const rowTr = (inner, pad = "28px 32px") => `<tr><td style="padding:${pad}">${inner}</td></tr>`;

  // Leitura de revista (Rodada 1): corpo em serifa 18px, primeiro parágrafo maior, subtítulo terracota e
  // frase em destaque grande. É o mesmo ritmo do formato "livre"; o corpo antigo em Helvetica 16px parecia relatório.
  let firstP = true;
  const body = a.corpo.filter((b) => String(b.x || "").trim()).map((b) => {
    if (b.t === "h") return `<h3 style="font:700 22px/1.25 ${serif};margin:34px 0 12px;color:${C.terra}">${esc(b.x)}</h3>`;
    if (b.t === "quote") return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0"><tr><td style="border-top:2px solid ${C.ink};border-bottom:2px solid ${C.ink};padding:20px 4px;text-align:center"><div style="font:900 48px/0.6 ${serif};color:${C.terra};height:24px">&ldquo;</div><div style="font:italic 700 24px/1.35 ${serif};color:${C.ink}">${esc(b.x)}</div></td></tr></table>`;
    if (firstP) { firstP = false; return `<p style="font:21px/1.6 ${serif};margin:0 0 20px;color:${C.ink}">${esc(b.x)}</p>`; }
    return `<p style="font:18px/1.75 ${serif};margin:0 0 20px;color:${C.ink}">${esc(b.x)}</p>`;
  }).join("");
  const wa = (t) => waUrl(quoteShareText({ text: t, permalink: link }));

  const radarLink = `color:${C.navy};text-decoration:underline`;
  const radar = e.radar.map((r) => `<div style="padding:14px 0;border-top:1px solid ${C.rule}"><div style="font:700 10px ${sans};letter-spacing:.12em;text-transform:uppercase;color:${C.navy}">${esc(r.tag)}</div><h3 style="font:700 18px/1.25 ${serif};margin:6px 0">${esc(r.titulo)}</h3><p style="font:15px/1.6 ${sans};margin:0 0 8px">${radarTextHtml(r.texto, radarLink)}</p>${r.pontoCego ? `<p style="font:14px/1.6 ${sans};margin:0"><b style="color:${C.terra};font-size:11px;letter-spacing:.12em;text-transform:uppercase">Ponto cego</b><br>${radarTextHtml(r.pontoCego, radarLink)}</p>` : ""}${radarFontesHtml(r.fontes, radarLink)}</div>`).join("");

  // O desfecho faz parte da história principal: vem logo depois do texto, antes da ideia-chave.
  const desfecho = f.numero || f.titulo ? `<div style="margin:30px 0 0;padding:22px 0;border-top:2px solid ${C.navy};border-bottom:1px solid ${C.rule}">${kicker("O desfecho do Ponto Cego")}<div style="font:900 56px/1 ${serif};color:${C.navy}">${esc(f.numero)}</div><div style="font:13px ${sans};color:${C.ink2};margin:4px 0 14px">${esc(f.legenda)}</div><h2 style="font:700 24px/1.2 ${serif};margin:0 0 10px">${esc(f.titulo)}</h2><p style="font:16px/1.7 ${sans};margin:0 0 10px">${esc(f.texto)}</p><p style="font:600 15px/1.6 ${sans};margin:0 0 8px">${esc(f.conversa)}</p>${f.fonte ? `<p style="font:12px ${sans};color:${C.ink2};margin:0">Fonte: ${sourceToHtml(f.fonte, `color:${C.navy};text-decoration:underline`, { search: false })}</p>` : ""}</div>` : "";

  const q = e.citacao || {};
  const citacao = q.frase ? `${rowTr(`<div style="text-align:center">${kicker("Citação do dia")}<div style="font:italic 700 24px/1.4 ${serif};color:${C.ink};margin:6px 0 12px">&ldquo;${esc(q.frase)}&rdquo;</div><div style="font:700 13px ${sans};color:${C.terra}">${esc(q.autor)}</div>${q.fonte ? `<div style="font:11px/1.6 ${sans};color:${C.ink2};margin-top:6px">Fonte: ${sourceToHtml(q.fonte, `color:${C.ink2};text-decoration:underline`, { search: false })}</div>` : ""}</div>`)}${rule}` : "";

  const btn = (href, txt) => `<a href="${href}" style="display:inline-block;background:${C.terra};color:#ffffff;font:700 14px ${sans};text-decoration:none;padding:13px 26px;border-radius:2px">${txt}</a>`;
  const vote = (r, txt) => `<a href="${base}/api/feedback?e=${esc(row.number)}&r=${r}&t=${token}" style="display:inline-block;margin:0 4px 6px 0;border:1px solid ${C.rule};background:${C.paper2};color:${C.ink};font:600 13px ${sans};text-decoration:none;padding:9px 14px;border-radius:2px">${txt}</a>`;

  const fontes = a.fontes.filter(Boolean).length ? `<p style="font:12px/1.6 ${sans};color:${C.ink2};margin:16px 0 0">Fontes: ${a.fontes.filter(Boolean).map((x) => sourceToHtml(x, `color:${C.navy};text-decoration:underline`, { search: false })).join(" · ")}</p>` : "";
  const replyHref = `mailto:${site.emailResposta}?subject=${encodeURIComponent("Re: Ponto Cego nº " + row.number)}`;

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(a.titulo || e.title)} · ${esc(site.nome)}</title></head>
<body style="margin:0;padding:0;background:${C.paper}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(row.preheader || e.pontoCego)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${C.paper}">
<tr><td align="center" style="padding:20px 32px 16px;border-bottom:3px double ${C.ink}"><a href="${base}" style="text-decoration:none"><span style="font:900 40px ${serif};color:${C.ink}">${esc(site.nome)}</span></a><div style="font:italic 15px ${serif};color:${C.ink2};margin-top:8px">${esc(site.tagline)}</div></td></tr>
<tr><td align="center" style="padding:14px 32px;font:12px ${sans};color:${C.ink2}">Edição nº ${esc(row.number)} · ${esc(date)} · ${readMinOf(e)} min de leitura</td></tr>
${listenRow(link, opts, "0 32px 6px", C.navy)}
${courtesyTopRow(opts.courtesy, "0 32px")}
${greetRow(opts, readMinOf(e), "10px 32px 4px")}
${spamNoticeRow(opts, "8px 32px 0")}
${rowTr(kicker("Espelho do Dia") + `<p style="font:24px/1.3 ${serif};margin:0 0 12px;text-align:center">${esc(e.espelho.texto)}</p><p style="font:15px/1.6 ${sans};margin:0;color:${C.ink2};text-align:center">${esc(e.espelho.sub)}</p>`)}
${rule}
${citacao}
${rowTr(kicker("O Ponto Cego" + (a.tag ? " · " + a.tag : "")) + `<h1 style="font:700 30px/1.15 ${serif};margin:0 0 12px">${esc(a.titulo)}</h1><p style="font:18px/1.5 ${sans};color:${C.ink2};margin:0 0 20px">${esc(a.dek)}</p>${body}${desfecho}
${a.ideiaChave ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0 22px"><tr><td style="background:${C.terra};padding:28px 26px;text-align:center"><div style="font:700 11px ${sans};letter-spacing:.2em;text-transform:uppercase;color:#ffffff;opacity:.9">A ideia que fica</div><div style="font:900 24px/1.3 ${serif};color:#ffffff;margin:12px 0 20px">${esc(a.ideiaChave)}</div><a href="${wa(a.ideiaChave)}" style="display:inline-block;background:#ffffff;color:${C.ink};font:700 14px ${sans};text-decoration:none;padding:12px 24px;border-radius:2px">Mandar no WhatsApp &rarr;</a></td></tr></table>` : ""}
${a.paraLevar ? `<p style="font:16px/1.6 ${sans};margin:0;padding-left:14px;border-left:3px solid ${C.navy}"><b style="color:${C.navy}">Para aplicar agora.</b> ${esc(a.paraLevar)}</p>` : ""}${fontes}`)}
${rule}
${rowTr(kicker("No Radar") + radar)}
${rule}
${rowTr(kicker("A Pausa") + `<p style="font:20px/1.45 ${serif};margin:0 0 18px">${esc(p.texto)}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.paper2};border:1px solid ${C.rule};padding:16px 20px"><div style="font:700 11px ${sans};letter-spacing:.12em;text-transform:uppercase;color:${C.navy}">${esc(i.tipo)}</div><div style="font:700 20px ${serif};margin:6px 0 2px">${esc(i.titulo)}</div><div style="font:13px ${sans};color:${C.ink2}">${esc(i.autor)}</div><p style="font:14px/1.6 ${sans};margin:8px 0 0">${esc(i.porque)}</p></td></tr></table><p style="font:16px/1.6 ${sans};margin:18px 0 14px">${esc(p.pergunta)}</p><a href="${replyHref}" style="font:700 14px ${sans};color:${C.navy}">Responder esta edição</a>`)}
${rule}
${shareRow({ replyHref, pad: "22px 32px 6px" })}
${opts.courtesy ? courtesyJoinRow(opts.courtesy, "22px 32px") : `${rowTr(`<div style="font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.navy};margin-bottom:10px">Como foi esta edição?</div>${vote("excelente", "Excelente")}${vote("boa", "Boa")}${vote("pode_melhorar", "Pode melhorar")}`, "22px 32px")}${referralRow(base, token, "6px 32px 22px")}`}
${signoffRow(opts, "10px 32px 6px")}
<tr><td align="center" style="padding:6px 32px 28px">${btn(lerUrl, "Ler no site")}</td></tr>
<tr><td align="center" style="padding:22px 32px;border-top:3px double ${C.ink};font:12px/1.7 ${sans};color:${C.ink2}">${esc(site.nome)} · <a href="${base}" style="color:${C.ink2}">${esc(site.dominio)}</a><br>${opts.courtesy ? courtesyFooterText(opts.courtesy, C.ink2) : `Você recebe este e-mail porque se inscreveu no ${esc(site.nome)}.<br><a href="${base}/padroes-editoriais" style="color:${C.ink2}">Padrões editoriais</a> · <a href="mailto:${site.emailContato}" style="color:${C.ink2}">${esc(site.emailContato)}</a> · <a href="${unsub}" style="color:${C.ink2}">Cancelar inscrição</a>`}</td></tr>
</table></td></tr></table></body></html>`;
}


// ---------------------------------------------------------------------------
// Layout do formato "livre": uma história só, com identidade própria.
// Tudo em tabelas + estilos inline (Gmail/Outlook/Apple Mail).
// ---------------------------------------------------------------------------
function styleBody(html) {
  const L = { serif, sans };
  let h = sanitizeHtml(html);
  // citação (frase em destaque): bloco grande com aspas terracota
  h = h.replace(/<blockquote>([\s\S]*?)<\/blockquote>/g, (_, inner) => {
    const txt = inner.replace(/<\/p>\s*<p>/g, "<br><br>").replace(/<\/?p>/g, "");
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:34px 0"><tr><td style="border-top:2px solid ${C.ink};border-bottom:2px solid ${C.ink};padding:22px 4px;text-align:center"><div style="font:900 54px/0.6 ${serif};color:${C.terra};height:26px">&ldquo;</div><div style="font:italic 700 25px/1.35 ${serif};color:${C.ink}">${txt}</div></td></tr></table>`;
  });
  // caixa de destaque
  h = h.replace(/<div class="box">([\s\S]*?)<\/div>/g, (_, inner) => {
    const txt = inner.replace(/<p>/g, `<p style="font:16px/1.65 ${sans};margin:0 0 10px;color:${C.ink}">`);
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0"><tr><td style="background:${C.paper2};border-left:6px solid ${C.terra};padding:20px 24px">${txt}</td></tr></table>`;
  });
  h = h.replace(/<hr>/g, `<p style="text-align:center;font:24px/1 ${serif};color:${C.terra};letter-spacing:.6em;margin:34px 0 34px .6em">&bull;&bull;&bull;</p>`);
  h = h.replace(/<h2>/g, `<h2 style="font:700 28px/1.18 ${serif};color:${C.ink};margin:42px 0 16px;padding-top:16px;border-top:3px solid ${C.ink}">`);
  h = h.replace(/<h3>/g, `<h3 style="font:700 21px/1.25 ${serif};color:${C.terra};margin:30px 0 10px">`);
  h = h.replace(/<ul>/g, `<ul style="margin:0 0 22px;padding-left:24px;color:${C.ink}">`).replace(/<ol>/g, `<ol style="margin:0 0 22px;padding-left:26px;color:${C.ink}">`);
  h = h.replace(/<li>/g, `<li style="font:18px/1.7 ${serif};margin:0 0 10px">`);
  h = h.replace(/<a href=/g, `<a style="color:${C.terra};text-decoration:underline" href=`);
  h = h.replace(/<strong>/g, `<strong style="font-weight:700;color:${C.ink}">`);
  // parágrafos (o primeiro, que abre a história, é maior)
  let first = true;
  h = h.replace(/<p>/g, () => {
    if (first) { first = false; return `<p style="font:21px/1.6 ${serif};margin:0 0 24px;color:${C.ink}">`; }
    return `<p style="font:18px/1.75 ${serif};margin:0 0 22px;color:${C.ink}">`;
  });
  return h;
}

function buildLivreEmailHtml(row, e, opts) {
  const base = appUrl();
  const date = new Date(String(row.edition_date).slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const link = `${base}/edicoes/${row.number}`;
  const token = opts.test ? "teste" : tokenTag(opts.provider);
  const unsub = opts.test ? `${base}/` : unsubTag(opts.provider);
  const lerUrl = readUrl(link, opts);
  const wa = (t) => waUrl(quoteShareText({ text: t, permalink: link }));
  const vote = (r, txt) => `<a href="${base}/api/feedback?e=${esc(row.number)}&r=${r}&t=${token}" style="display:inline-block;margin:0 6px 8px 0;border:1px solid ${C.rule};background:#ffffff;color:${C.ink};font:600 13px ${sans};text-decoration:none;padding:10px 16px;border-radius:2px">${txt}</a>`;
  const fontes = (e.fontes || []).filter(Boolean);
  const replyHref = `mailto:${site.emailResposta}?subject=${encodeURIComponent("Re: Ponto Cego nº " + row.number)}`;
  const pad = "0 36px";

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(e.title)} · ${esc(site.nome)}</title></head>
<body style="margin:0;padding:0;background:#EDE8DB">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(row.preheader || e.pontoCego || e.dek)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDE8DB"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background:${C.paper}">
<tr><td align="right" style="padding:10px 18px;font:11px ${sans};color:${C.ink2}"><a href="${lerUrl}" style="color:${C.ink2}">Ver no navegador</a></td></tr>
<tr><td align="center" style="background:${C.ink};padding:34px 24px 26px"><a href="${base}" style="text-decoration:none"><div style="font:900 48px/1 ${serif};color:#ffffff;letter-spacing:-.01em">${esc(site.nome)}</div></a><div style="font:italic 16px/1.4 ${serif};color:#D9D3C3;margin-top:12px">${esc(site.tagline)}</div></td></tr>
<tr><td style="background:${C.terra};height:6px;line-height:6px;font-size:0">&nbsp;</td></tr>
<tr><td align="center" style="padding:14px 24px;font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.ink2};border-bottom:1px solid ${C.rule}">${esc(date)} &nbsp;·&nbsp; Edição nº ${esc(row.number)} &nbsp;·&nbsp; ${readMinOf(e)} min</td></tr>

${listenRow(link, opts, "14px 36px 0", C.terra)}
${courtesyTopRow(opts.courtesy, "0 36px")}
${greetRow(opts, readMinOf(e), "30px 36px 0")}
${spamNoticeRow(opts, "14px 36px 0")}
<tr><td style="padding:26px 36px 6px"><span style="display:inline-block;background:${C.terra};color:#ffffff;font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;padding:5px 10px">${esc(e.tag || "Ponto Cego")}</span>
<h1 style="font:900 38px/1.08 ${serif};color:${C.ink};margin:18px 0 14px;letter-spacing:-.015em">${esc(e.title)}</h1>
<p style="font:20px/1.5 ${serif};font-style:italic;color:${C.ink2};margin:0 0 18px">${esc(e.dek)}</p>
<div style="font:700 12px ${sans};letter-spacing:.08em;text-transform:uppercase;color:${C.ink2}">Por Equipe Ponto Cego</div></td></tr>

${e.pontoCego ? `<tr><td style="padding:26px 36px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.ink};padding:22px 26px"><div style="font:700 11px ${sans};letter-spacing:.18em;text-transform:uppercase;color:${C.terra};margin-bottom:8px">&#9679; A descoberta</div><div style="font:700 22px/1.35 ${serif};color:#ffffff">${esc(e.pontoCego)}</div></td></tr></table></td></tr>` : ""}

<tr><td style="padding:34px 36px 8px">${styleBody(e.html)}</td></tr>

${e.ideia ? `<tr><td style="padding:14px 36px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.terra};padding:30px 28px;text-align:center"><div style="font:700 11px ${sans};letter-spacing:.2em;text-transform:uppercase;color:#ffffff;opacity:.9">A ideia que fica</div><div style="font:900 26px/1.3 ${serif};color:#ffffff;margin:12px 0 22px">${esc(e.ideia)}</div><a href="${wa(e.ideia)}" style="display:inline-block;background:#ffffff;color:${C.ink};font:700 14px ${sans};text-decoration:none;padding:13px 26px;border-radius:2px">Mandar no WhatsApp &rarr;</a></td></tr></table></td></tr>` : ""}

${fontes.length ? `<tr><td style="padding:22px 36px 0"><p style="font:12px/1.7 ${sans};color:${C.ink2};margin:0"><b style="letter-spacing:.1em;text-transform:uppercase">Fontes</b><br>${fontes.map((x) => sourceToHtml(x, `color:${C.terra};text-decoration:underline`, { search: false })).join("<br>")}</p></td></tr>` : ""}

<tr><td style="padding:30px 36px 0"><div style="border-top:3px double ${C.ink};height:1px;line-height:1px">&nbsp;</div></td></tr>
${shareRow({ replyHref, pad: "22px 36px 6px" })}
${opts.courtesy ? courtesyJoinRow(opts.courtesy, "14px 36px 6px") : `<tr><td style="padding:14px 36px 6px"><div style="font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.ink};margin-bottom:10px">Como foi esta edição?</div>${vote("excelente", "Excelente")}${vote("boa", "Boa")}${vote("pode_melhorar", "Pode melhorar")}</td></tr>${referralRow(base, token, "14px 36px 6px")}`}
${signoffRow(opts, "22px 36px 0")}
<tr><td align="center" style="padding:20px 36px 30px"><a href="${lerUrl}" style="font:700 14px ${sans};color:${C.terra}">Ler no site &rarr;</a></td></tr>
<tr><td align="center" style="background:${C.ink};padding:24px 28px;font:12px/1.8 ${sans};color:#BDB7A7">${esc(site.nome)} &middot; <a href="${base}" style="color:#BDB7A7">${esc(site.dominio)}</a><br>${opts.courtesy ? courtesyFooterText(opts.courtesy, "#BDB7A7") : `Você recebe este e-mail porque se inscreveu no ${esc(site.nome)}.<br><a href="${base}/padroes-editoriais" style="color:#BDB7A7">Padrões editoriais</a> · <a href="mailto:${site.emailContato}" style="color:#BDB7A7">${esc(site.emailContato)}</a> · <a href="${unsub}" style="color:#BDB7A7">Cancelar inscrição</a>`}</td></tr>
</table></td></tr></table></body></html>`;
}


// ---------------------------------------------------------------------------
// Indicação (convite enviado por um leitor). Blocos em tabelas + estilos inline, como o resto do e-mail.
// ---------------------------------------------------------------------------

/** Faixa no topo do convite: diz QUEM lembrou da pessoa (ou mantém o mistério), o posicionamento e o aviso de beta. */
function courtesyTopRow(courtesy, pad = "0 36px") {
  if (!courtesy) return "";
  const quem = courtesy.anonymous || !courtesy.referrerNome ? "" : esc(courtesy.referrerNome);
  const titulo = quem ? `Quem lembrou de você foi ${quem}.` : "Alguém que tem o seu contato lembrou de você.";
  return `<tr><td style="padding:${pad}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 0"><tr><td style="background:${C.paper2};border-left:5px solid ${C.terra};padding:16px 20px;font:15px/1.55 ${sans};color:${C.ink}"><b>${titulo}</b><br>Aqui falamos com gente inteligente &mdash; e gente inteligente fala de ideias. Por isso este convite chegou até você.<br><span style="font-size:13px;color:${C.ink2}">O Ponto Cego ainda está em fase beta. Por trás de cada edição há um trabalho pesado de pesquisa e curadoria para entregar algo afiado sem tomar o seu dia. Se quiser mandar uma sugestão de tema, livro ou ajuste, é só responder este e-mail: o espaço é seu.</span></td></tr></table></td></tr>`;
}

/** Convite para entrar, no fim do e-mail. */
function courtesyJoinRow(courtesy, pad = "14px 36px 6px") {
  if (!courtesy?.joinUrl) return "";
  const quem = courtesy.anonymous || !courtesy.referrerNome ? "" : esc(courtesy.referrerNome);
  const frase = quem
    ? `${quem} lê o ${esc(site.nome)} e achou que você ia gostar de entrar nessa conversa. É grátis e chega sem hora marcada.`
    : `Alguém que lê o ${esc(site.nome)} achou que você ia gostar de entrar nessa conversa. É grátis e chega sem hora marcada.`;
  return `<tr><td style="padding:${pad}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.ink};padding:26px 26px;text-align:center"><div style="font:700 11px ${sans};letter-spacing:.18em;text-transform:uppercase;color:${C.terra};margin-bottom:10px">&#9679; Gostou?</div><div style="font:700 20px/1.4 ${serif};color:#ffffff;margin:0 0 18px">${frase}</div><a href="${esc(courtesy.joinUrl)}" style="display:inline-block;background:${C.terra};color:#ffffff;font:700 14px ${sans};text-decoration:none;padding:13px 26px;border-radius:2px">Quero entrar na conversa</a></td></tr></table></td></tr>`;
}

/** Bloco "Lembrou de alguém?" no fim de TODA edição enviada aos leitores. O link leva o TOKEN do leitor. */
function referralRow(base, token, pad = "14px 36px 6px") {
  return `<tr><td style="padding:${pad}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.paper2};border-left:5px solid ${C.terra};padding:20px 22px"><div style="font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.terra};margin-bottom:8px">Lembrou de alguém?</div><div style="font:16px/1.6 ${sans};color:${C.ink};margin:0 0 14px">Me diga o nome e o e-mail da pessoa. Eu mando uma edição de cortesia para ela, de graça, dizendo que foi você quem lembrou dela.</div><a href="${base}/indicar?t=${token}" style="display:inline-block;background:${C.terra};color:#ffffff;font:700 14px ${sans};text-decoration:none;padding:12px 24px;border-radius:2px">Mandar uma cortesia</a></td></tr></table></td></tr>`;
}

/** Rodapé do convite: por que a pessoa recebeu, que é uma vez só (LGPD) e o link REAL para não receber mais nada. */
function courtesyFooterText(courtesy, linkColor = C.ink2) {
  const quem = courtesy.anonymous || !courtesy.referrerNome ? "alguém que tem o seu contato" : esc(courtesy.referrerNome);
  const sair = courtesy.optOutUrl ? ` Se preferir não receber mais nada, <a href="${esc(courtesy.optOutUrl)}" style="color:${linkColor}">fique à vontade para sair com um clique</a>.` : "";
  return `Você recebeu este e-mail uma única vez porque ${quem} escolheu você a dedo para conhecer a Ponto Cego. Ninguém consegue te mandar outro convite, e você só entra na lista se você mesmo decidir se inscrever.${sair}`;
}
