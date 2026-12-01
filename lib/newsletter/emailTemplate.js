// Gera o HTML do e-mail de uma edição (tabelas + estilos inline, para funcionar em Gmail/Outlook).
// Baseado em tools/gerar-email.js da versão estática.
import { normalizeContent, readMinOf } from "./edition";
import { site } from "../site";

const esc = (t) => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const C = { paper: "#F9F7F2", paper2: "#F0ECE1", ink: "#141413", ink2: "#57554E", navy: "#1E3A5F", terra: "#B84A27", rule: "#DCD6C8" };
const serif = "Georgia,'Times New Roman',serif";
const sans = "Helvetica,Arial,sans-serif";

function appUrl() { return (process.env.APP_URL || site.url).replace(/\/$/, ""); }

/**
 * @param row   linha de `editions` (number, edition_date, content)
 * @param opts  { test: true } troca os merge tags do Brevo por valores neutros (e-mail de teste não passa pela lista)
 */
export function buildEditionEmailHtml(row, opts = {}) {
  const e = normalizeContent(row.content);
  const base = appUrl();
  const a = e.angulo, f = e.foraDeSerie, p = e.pausa, i = p.indicacao;
  const date = new Date(String(row.edition_date).slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const link = `${base}/edicoes/${row.number}`;
  const token = opts.test ? "teste" : "{{ contact.TOKEN }}";
  const unsub = opts.test ? `${base}/` : "{{ unsubscribe }}";

  const kicker = (t) => `<div style="font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.navy};margin-bottom:8px">${esc(t)}</div>`;
  const rule = `<tr><td style="padding:0 32px"><div style="border-top:1px solid ${C.rule};height:1px;line-height:1px">&nbsp;</div></td></tr>`;
  const rowTr = (inner, pad = "28px 32px") => `<tr><td style="padding:${pad}">${inner}</td></tr>`;

  const body = a.corpo.filter((b) => String(b.x || "").trim()).map((b) => b.t === "h"
    ? `<h3 style="font:700 21px/1.25 ${serif};margin:22px 0 8px;color:${C.ink}">${esc(b.x)}</h3>`
    : b.t === "quote"
      ? `<p style="font:italic 22px/1.35 ${serif};margin:18px 0;padding-left:16px;border-left:4px solid ${C.navy};color:${C.ink}">“${esc(b.x)}”</p>`
      : `<p style="font:16px/1.7 ${sans};margin:0 0 14px;color:${C.ink}">${esc(b.x)}</p>`).join("");

  const radar = e.radar.map((r) => `<div style="padding:14px 0;border-top:1px solid ${C.rule}"><div style="font:700 10px ${sans};letter-spacing:.12em;text-transform:uppercase;color:${C.navy}">${esc(r.tag)}</div><h3 style="font:700 18px/1.25 ${serif};margin:6px 0">${esc(r.titulo)}</h3><p style="font:15px/1.6 ${sans};margin:0 0 8px">${esc(r.texto)}</p><p style="font:14px/1.6 ${sans};margin:0"><b style="color:${C.terra};font-size:11px;letter-spacing:.12em;text-transform:uppercase">Ponto cego</b><br>${esc(r.pontoCego)}</p></div>`).join("");

  const btn = (href, txt) => `<a href="${href}" style="display:inline-block;background:${C.terra};color:#ffffff;font:700 14px ${sans};text-decoration:none;padding:13px 26px;border-radius:2px">${txt}</a>`;
  const vote = (r, txt) => `<a href="${base}/api/feedback?e=${esc(row.number)}&r=${r}&t=${token}" style="display:inline-block;margin:0 4px 6px 0;border:1px solid ${C.rule};background:${C.paper2};color:${C.ink};font:600 13px ${sans};text-decoration:none;padding:9px 14px;border-radius:2px">${txt}</a>`;

  const fontes = a.fontes.filter(Boolean).length ? `<p style="font:12px/1.6 ${sans};color:${C.ink2};margin:16px 0 0">Fontes: ${a.fontes.filter(Boolean).map(esc).join(" · ")}</p>` : "";
  const replyHref = `mailto:${site.emailResposta}?subject=${encodeURIComponent("Re: Ponto Cego nº " + row.number)}`;

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(a.titulo || e.title)} · ${esc(site.nome)}</title></head>
<body style="margin:0;padding:0;background:${C.paper}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(row.preheader || e.pontoCego)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${C.paper}">
<tr><td align="center" style="padding:20px 32px 16px;border-bottom:3px double ${C.ink}"><a href="${base}" style="font:900 40px ${serif};color:${C.ink};text-decoration:none">${esc(site.nome)}</a><div style="font:italic 15px ${serif};color:${C.ink2};margin-top:8px">${esc(site.tagline)}</div></td></tr>
<tr><td align="center" style="padding:14px 32px;font:12px ${sans};color:${C.ink2}">Edição nº ${esc(row.number)} · ${esc(date)} · ${readMinOf(e)} min de leitura</td></tr>
${rowTr(kicker("Espelho do Dia") + `<p style="font:24px/1.3 ${serif};margin:0 0 12px;text-align:center">${esc(e.espelho.texto)}</p><p style="font:15px/1.6 ${sans};margin:0;color:${C.ink2};text-align:center">${esc(e.espelho.sub)}</p>`)}
${rule}
${rowTr(kicker("O Ângulo Morto · " + a.tag) + `<h1 style="font:700 30px/1.15 ${serif};margin:0 0 12px">${esc(a.titulo)}</h1><p style="font:18px/1.5 ${sans};color:${C.ink2};margin:0 0 20px">${esc(a.dek)}</p>${body}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0"><tr><td style="background:${C.paper2};border-left:5px solid ${C.terra};padding:20px 22px"><div style="font:700 11px ${sans};letter-spacing:.12em;text-transform:uppercase;color:${C.terra}">A ideia-chave</div><p style="font:22px/1.3 ${serif};margin:8px 0 0">${esc(a.ideiaChave)}</p></td></tr></table>
<p style="font:15px/1.6 ${sans};margin:0"><b style="color:${C.navy}">Para levar hoje.</b> ${esc(a.paraLevar)}</p>${fontes}`)}
${rule}
${rowTr(kicker("No Radar") + radar)}
${rule}
${rowTr(kicker("Fora de Série") + `<div style="font:900 56px/1 ${serif};color:${C.navy}">${esc(f.numero)}</div><div style="font:13px ${sans};color:${C.ink2};margin:4px 0 14px">${esc(f.legenda)}</div><h2 style="font:700 24px/1.2 ${serif};margin:0 0 10px">${esc(f.titulo)}</h2><p style="font:16px/1.7 ${sans};margin:0 0 10px">${esc(f.texto)}</p><p style="font:600 15px/1.6 ${sans};margin:0 0 8px">${esc(f.conversa)}</p>${f.fonte ? `<p style="font:12px ${sans};color:${C.ink2};margin:0">Fonte: ${esc(f.fonte)}</p>` : ""}`)}
${rule}
${rowTr(kicker("A Pausa") + `<p style="font:20px/1.45 ${serif};margin:0 0 18px">${esc(p.texto)}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.paper2};border:1px solid ${C.rule};padding:16px 20px"><div style="font:700 11px ${sans};letter-spacing:.12em;text-transform:uppercase;color:${C.navy}">${esc(i.tipo)}</div><div style="font:700 20px ${serif};margin:6px 0 2px">${esc(i.titulo)}</div><div style="font:13px ${sans};color:${C.ink2}">${esc(i.autor)}</div><p style="font:14px/1.6 ${sans};margin:8px 0 0">${esc(i.porque)}</p></td></tr></table><p style="font:16px/1.6 ${sans};margin:18px 0 14px">${esc(p.pergunta)}</p><a href="${replyHref}" style="font:700 14px ${sans};color:${C.navy}">Responder esta edição</a>`)}
${rule}
${rowTr(`<div style="font:700 11px ${sans};letter-spacing:.14em;text-transform:uppercase;color:${C.navy};margin-bottom:10px">Como foi esta edição?</div>${vote("excelente", "Excelente")}${vote("boa", "Boa")}${vote("pode_melhorar", "Pode melhorar")}`, "22px 32px")}
<tr><td align="center" style="padding:6px 32px 28px">${btn(link, "Ler no site")}</td></tr>
<tr><td align="center" style="padding:22px 32px;border-top:3px double ${C.ink};font:12px/1.7 ${sans};color:${C.ink2}">${esc(site.nome)} · <a href="${base}" style="color:${C.ink2}">${esc(site.dominio)}</a><br>Você recebe este e-mail porque se inscreveu no ${esc(site.nome)}.<br><a href="${unsub}" style="color:${C.ink2}">Cancelar inscrição</a></td></tr>
</table></td></tr></table></body></html>`;
}
