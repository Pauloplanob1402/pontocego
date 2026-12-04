// Convite por indicação: o PRIMEIRO contato com alguém que nunca falou com ptcego.com.br.
// Para o Gmail isso é e-mail frio, então segue a regra "brevidade inteligente":
// uma saudação, três frases, UM botão para o próprio domínio, um convite a responder e o descadastro discreto.
// Sem a edição inteira, sem imagem, sem UTM, sem link externo, HTML curto com versão em texto puro.
import { firstName } from "../names";
import { normalizeContent, readMinOf } from "../newsletter/edition";
import { site } from "../site";

const esc = (t) => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const C = { paper: "#F9F7F2", ink: "#141413", ink2: "#6B685F", terra: "#B84A27", rule: "#DCD6C8" };
const serif = "Georgia,'Times New Roman',serif";
const sans = "Helvetica,Arial,sans-serif";

/** Dados do texto: tudo que muda de um convite para outro fica aqui, para HTML e texto puro nunca divergirem. */
function copy({ edition, friendNome, referrerNome, anonymous }) {
  const e = normalizeContent(edition.content);
  const amigo = firstName(friendNome) || "leitor";
  const quem = anonymous ? "" : firstName(referrerNome);
  return {
    amigo, quem,
    titulo: e.title || e.angulo?.titulo || edition.subject,
    min: readMinOf(e),
    numero: edition.number,
    subject: quem ? `${quem} lembrou de você` : "Alguém lembrou de você",
    preheader: `Uma leitura de ${readMinOf(e)} minutos. Sem compromisso.`,
    abertura: quem ? `${quem} lembrou de você e quis te apresentar o ${site.nome}.` : `Alguém que tem o seu contato lembrou de você e quis te apresentar o ${site.nome}.`,
    sobre: "Uma newsletter curta sobre o detalhe psicológico por trás do que move o mundo.",
  };
}

export function buildInviteEmail({ edition, friendNome, referrerNome, anonymous, readUrl, optOutUrl }) {
  const c = copy({ edition, friendNome, referrerNome, anonymous });
  const cta = `Ler a edição nº ${c.numero}`;
  const footerWho = c.quem ? esc(c.quem) : "alguém que tem o seu contato";

  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(site.nome)}</title>
<style>@media (max-width:520px){.pc-pad{padding-left:22px!important;padding-right:22px!important}.pc-h{font-size:26px!important}.pc-btn{display:block!important;text-align:center!important}}</style></head>
<body style="margin:0;padding:0;background:${C.paper}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.paper}">${esc(c.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px">
<tr><td class="pc-pad" align="center" style="padding:0 32px 22px"><span style="font:900 26px ${serif};color:${C.ink};letter-spacing:-.01em">${esc(site.nome)}</span></td></tr>
<tr><td class="pc-pad" style="padding:22px 32px 0;border-top:1px solid ${C.rule}">
<p class="pc-h" style="font:700 28px/1.25 ${serif};color:${C.ink};margin:0 0 18px">Olá, ${esc(c.amigo)}.</p>
<p style="font:19px/1.65 ${serif};color:${C.ink};margin:0 0 14px">${esc(c.abertura)}</p>
<p style="font:19px/1.65 ${serif};color:${C.ink};margin:0 0 26px">${esc(c.sobre)} ${esc(String(c.min))} minutos, sem ruído.</p>
<p style="font:15px/1.5 ${sans};color:${C.ink2};margin:0 0 14px">Para começar, a edição mais recente:<br><i style="font-family:${serif};font-size:17px;color:${C.ink}">${esc(c.titulo)}</i></p>
<a class="pc-btn" href="${esc(readUrl)}" style="display:inline-block;background:${C.terra};color:#ffffff;font:700 15px ${sans};text-decoration:none;padding:14px 28px;border-radius:3px">${esc(cta)}</a>
<p style="font:17px/1.6 ${serif};color:${C.ink};margin:30px 0 0">Se gostar, responda este e-mail com uma palavra. Eu leio todas.</p>
</td></tr>
<tr><td class="pc-pad" style="padding:34px 32px 0"><p style="font:12px/1.7 ${sans};color:${C.ink2};margin:0;border-top:1px solid ${C.rule};padding-top:18px">Você recebeu este e-mail uma única vez porque ${footerWho} indicou você. Nada mais será enviado, a menos que você mesmo decida assinar. <a href="${esc(optOutUrl)}" style="color:${C.ink2}">Não quero receber</a></p></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `Olá, ${c.amigo}.`, "",
    c.abertura,
    `${c.sobre} ${c.min} minutos, sem ruído.`, "",
    `Para começar, a edição mais recente: ${c.titulo}`,
    `${cta}: ${readUrl}`, "",
    "Se gostar, responda este e-mail com uma palavra. Eu leio todas.", "",
    "--",
    `Você recebeu este e-mail uma única vez porque ${c.quem || "alguém que tem o seu contato"} indicou você. Nada mais será enviado, a menos que você mesmo decida assinar.`,
    `Não quero receber: ${optOutUrl}`,
  ].join("\n");

  return { subject: c.subject, htmlContent: html, textContent: text, fromName: c.quem ? `${c.quem} via ${site.nome}` : site.nome };
}
