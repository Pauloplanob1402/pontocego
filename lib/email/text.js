// HTML -> texto puro (versão text/plain do e-mail). Mantém parágrafos e deixa cada link legível: "texto (https://...)".
// Gmail desconfia de e-mail só em HTML; a parte text/plain bem formatada é um dos sinais mais baratos de legitimidade.
const ENT = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&rsquo;": "’", "&ldquo;": "“", "&rdquo;": "”", "&mdash;": ",", "&middot;": "·" };

export function htmlToText(html) {
  let t = String(html || "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<div[^>]*display:none[^>]*>[\s\S]*?<\/div>/gi, "") // preheader escondido
    .replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
      const label = inner.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      if (!label || /^mailto:/i.test(href)) return label || href.replace(/^mailto:/i, "");
      return label === href ? href : `${label} (${href})`;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|tr|li|table)>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z#0-9]+;/gi, (m) => ENT[m.toLowerCase()] ?? " ");
  return t.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
