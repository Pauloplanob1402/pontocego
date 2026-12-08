// Utilitários do formato "livre" (uma história só, escrita num editor simples):
//  - sanitizeHtml: deixa só um conjunto pequeno de tags seguras (sem estilos, sem scripts)
//  - markdownToHtml: converte texto de IA (## título, **negrito**, > citação, - lista) em HTML
//  - parseLivre: lê o texto completo de uma edição (título, linha fina, tema... + corpo)
//  - htmlToText: texto puro, para contar palavras

const escHtml = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => escHtml(s).replace(/"/g, "&quot;");
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const SAFE_HREF = /^(https?:\/\/|mailto:)/i;
const TAG_MAP = { b: "strong", strong: "strong", i: "em", em: "em", u: "u", h1: "h2", h2: "h2", h3: "h3", h4: "h3", h5: "h3", h6: "h3", p: "p", div: "p", br: "br", hr: "hr", ul: "ul", ol: "ol", li: "li", blockquote: "blockquote", a: "a" };
const VOID = new Set(["br", "hr"]);

export function sanitizeHtml(input) {
  let html = String(input || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|head|title|iframe|object|embed)[\s\S]*?<\/\1\s*>/gi, "");
  const out = [];
  const stack = [];
  const skipped = [];
  const INLINE = new Set(["strong", "em", "u", "a"]);
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+|<)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) { out.push(m[4] === "<" ? "&lt;" : m[4].replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z]+);)/gi, "&amp;").replace(/>/g, "&gt;")); continue; }
    const closing = m[1] === "/";
    const raw = m[2].toLowerCase();
    const attrs = m[3] || "";
    let tag = TAG_MAP[raw];
    if (!tag) continue;
    // <div class="box"> é a "caixa de destaque"; qualquer outro div vira parágrafo.
    let isBox = false;
    if (raw === "div" && /class\s*=\s*["'][^"']*\bbox\b/i.test(attrs)) { isBox = true; tag = "div"; }
    if (closing) {
      const key = isBox ? "div" : tag;
      if (INLINE.has(key) && skipped.lastIndexOf(key) !== -1 && stack.lastIndexOf(key) === -1) { skipped.splice(skipped.lastIndexOf(key), 1); continue; }
      const idx = stack.lastIndexOf(key);
      if (idx === -1) continue;
      while (stack.length - 1 > idx) out.push(`</${stack.pop()}>`);
      stack.pop(); out.push(`</${key}>`);
      continue;
    }
    if (VOID.has(tag)) { out.push(`<${tag}>`); continue; }
    // formatação em linha fora de qualquer bloco (ex.: <b> envolvendo tudo, do Google Docs) é descartada
    if (INLINE.has(tag) && !stack.some((x) => !INLINE.has(x))) { if (tag !== "a") { skipped.push(tag); continue; } }
    if (tag === "a") {
      const href = (attrs.match(/href\s*=\s*"([^"]*)"|href\s*=\s*'([^']*)'|href\s*=\s*([^\s>]+)/i) || []).slice(1).find(Boolean) || "";
      const clean = href.replace(/&amp;/g, "&").trim();
      if (!SAFE_HREF.test(clean)) continue;
      stack.push("a"); out.push(`<a href="${escAttr(clean)}">`); continue;
    }
    // blocos dentro de parágrafo fecham o parágrafo aberto
    if (["p", "h2", "h3", "ul", "ol", "blockquote", "div"].includes(tag) && stack[stack.length - 1] === "p") out.push(`</${stack.pop()}>`);
    const key = tag;
    stack.push(key);
    out.push(isBox ? '<div class="box">' : `<${tag}>`);
  }
  while (stack.length) out.push(`</${stack.pop()}>`);
  let res = out.join("");
  // texto solto no topo vira parágrafo
  res = wrapLoose(res);
  res = res.replace(/<p>(\s|<br>|&nbsp;)*<\/p>/gi, "").replace(/<(strong|em|u)>(\s|&nbsp;)*<\/\1>/gi, "");
  return res.trim();
}

function wrapLoose(html) {
  const parts = [];
  const re = /<(\/?)(p|h2|h3|ul|ol|li|blockquote|div|hr)\b[^>]*>/gi;
  let depth = 0, last = 0, m;
  let buf = "";
  const flush = (txt) => { if (txt.replace(/<br>|&nbsp;|\s/g, "")) parts.push(`<p>${txt.trim()}</p>`); };
  while ((m = re.exec(html))) {
    if (depth === 0) { buf += html.slice(last, m.index); flush(buf); buf = ""; parts.push(m[0]); } else { parts.push(html.slice(last, m.index), m[0]); }
    const closing = m[1] === "/"; const t = m[2].toLowerCase();
    if (t !== "hr") depth += closing ? -1 : 1;
    last = re.lastIndex;
  }
  const tail = html.slice(last);
  if (depth === 0) flush(buf + tail); else parts.push(tail);
  return parts.join("");
}

export function htmlToText(html) {
  return String(html || "").replace(/<(br|\/p|\/h2|\/h3|\/li|\/blockquote|\/div)\s*>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}

function inline(raw) {
  let s = escHtml(raw);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, (_, t, u) => `<a href="${escAttr(u.replace(/&amp;/g, "&"))}">${t}</a>`);
  s = s.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>").replace(/__([^_\n]+?)__/g, "<strong>$1</strong>");
  s = s.replace(/(^|[\s(“"'])\*([^*\n]+?)\*(?=$|[\s.,;:!?)”"'])/g, "$1<em>$2</em>").replace(/(^|[\s(“"'])_([^_\n]+?)_(?=$|[\s.,;:!?)”"'])/g, "$1<em>$2</em>");
  s = s.replace(/(^|[\s(>])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (_, a, u) => /href="$/.test(a) ? _ : `${a}<a href="${u}">${u}</a>`);
  return s;
}

/** Cada linha não vazia vira um parágrafo; ##, ###, >, listas e --- são reconhecidos. */
export function markdownToHtml(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const out = [];
  let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const l of lines) {
    const t = l.trim();
    if (!t) { close(); continue; }
    let m;
    if ((m = t.match(/^#{1,2}\s+(.+)$/))) { close(); out.push(`<h2>${inline(m[1])}</h2>`); }
    else if ((m = t.match(/^#{3,6}\s+(.+)$/))) { close(); out.push(`<h3>${inline(m[1])}</h3>`); }
    else if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { close(); out.push("<hr>"); }
    else if ((m = t.match(/^>\s?(.*)$/))) { close(); out.push(`<blockquote><p>${inline(m[1])}</p></blockquote>`); }
    else if ((m = t.match(/^[-*•]\s+(.+)$/))) { if (list !== "ul") { close(); list = "ul"; out.push("<ul>"); } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = t.match(/^\d+[.)]\s+(.+)$/))) { if (list !== "ol") { close(); list = "ol"; out.push("<ol>"); } out.push(`<li>${inline(m[1])}</li>`); }
    else { close(); out.push(`<p>${inline(t)}</p>`); }
  }
  close();
  return out.join("").replace(/<\/blockquote><blockquote>/g, "");
}

const LABELS = {
  "linha fina": "dek", "dek": "dek", "subtitulo": "dek",
  "tema": "tag", "categoria": "tag",
  "descoberta": "pontoCego", "a descoberta": "pontoCego", "ponto cego": "pontoCego", "frase do ponto cego": "pontoCego", "o ponto cego": "pontoCego",
  "assunto": "subject", "assunto do e mail": "subject",
  "autor": "autor", "por": "autor",
  "titulo": "title",
  "ideia que fica": "ideia", "a ideia que fica": "ideia", "ideia chave": "ideia",
  "fontes": "fontes", "fonte": "fontes",
  "criterio": "nota", "criterio da escolha": "nota", "nota do editor": "nota",
};

/**
 * Texto completo da edição -> campos do editor.
 *  - primeira linha "# Título" (ou "Título: ...") vira o título
 *  - "Linha fina:", "Tema:", "Descoberta:", "Assunto:", "Autor:", "Ideia que fica:", "Fontes:" viram campos
 *  - o resto é o corpo (markdown simples)
 */
export function parseLivre(raw, temas = []) {
  const lines = String(raw || "").replace(/\r/g, "").replace(/\*\*/g, (m) => m).split("\n");
  const f = { title: "", dek: "", tag: "", pontoCego: "", subject: "", autor: "", ideia: "", fontes: [], nota: "" };
  const body = [];
  let titleDone = false, field = null, found = 0;
  const strip = (s) => s.replace(/\*\*/g, "").trim();
  for (const line of lines) {
    const t = line.trim();
    const h1 = t.match(/^#\s+(.+)$/);
    if (h1 && !titleDone && !f.title) { f.title = strip(h1[1]); titleDone = true; field = null; found++; continue; }
    const lab = strip(t.replace(/^[-*•]\s+/, "")).match(/^([^:]{2,30}?)\s*:\s*(.*)$/);
    const key = lab && LABELS[norm(lab[1])];
    if (key && !(key === "fontes" && body.length === 0 && !f.title && false)) {
      field = key; found++;
      const v = lab[2].trim();
      if (key === "fontes") { if (v) f.fontes.push(v); }
      else if (v) f[key] = v;
      continue;
    }
    if (field === "fontes" && t) { f.fontes.push(t.replace(/^([-*•]|\d+[.)])\s*/, "")); continue; }
    if (field === "ideia" && t && !/^#/.test(t)) { f.ideia += (f.ideia ? " " : "") + strip(t); continue; }
    if (field && !t) { field = null; if (!body.length) continue; }
    if (field && field !== "fontes" && field !== "ideia" && t) { f[field] += (f[field] ? " " : "") + strip(t); continue; }
    field = null;
    body.push(line);
  }
  if (f.tag) { const n = norm(f.tag); const tm = temas.find((x) => norm(x.nome) === n || x.id === n); if (tm) f.tag = tm.nome; }
  const bodyMd = body.join("\n").trim();
  return { ...f, bodyMd, found };
}


/**
 * Fonte -> HTML com link clicável.
 *  - "[Título](https://...)" ou uma URL solta na linha viram link de verdade;
 *  - sem URL, o texto vira um link de busca no Google (para o leitor chegar na fonte com um clique).
 */
export function sourceToHtml(text, linkStyle = "", opts = {}) {
  const raw = String(text || "").trim();
  if (!raw) return "";
  const st = linkStyle ? ` style="${escAttr(linkStyle)}"` : "";
  // "Título, Veículo (ano) https://..." -> o título vira o link
  const tail = raw.match(/^(.*?)[\s—–-]*\(?(https?:\/\/[^\s)]+?)\)?[.,;]?$/);
  if (tail && tail[1].trim() && !/\]\(/.test(raw)) return `<a href="${escAttr(tail[2])}"${st}>${escHtml(tail[1].trim().replace(/[—–,:-]+$/, "").trim())}</a>`;
  let found = false;
  let s = escHtml(raw);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => { found = true; return `<a href="${escAttr(u.replace(/&amp;/g, "&"))}"${st}>${t}</a>`; });
  s = s.replace(/(^|[\s(>])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (m, pre, u) => {
    if (/href="$/.test(pre)) return m;
    found = true;
    return `${pre}<a href="${u}"${st}>${u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>`;
  });
  if (found) return s;
  if (opts.search === false) return s; // e-mail: fonte sem endereço fica em texto puro (link de busca do Google pesa no spam)
  return `<a href="https://www.google.com/search?q=${encodeURIComponent(raw)}"${st}>${s}</a>`;
}


/**
 * Lista de fontes escrita em texto -> array. Aceita uma por linha, separadas por ";" ou por " · ".
 * Remove marcadores ("- ", "1. ") e entradas vazias.
 */
export function splitSources(input) {
  const arr = Array.isArray(input) ? input : [input];
  return arr.flatMap((x) => String(x == null ? "" : x).split(/\n+|\s*;\s+|\s+[·•]\s+/))
    .map((x) => x.trim().replace(/^([-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

/**
 * Rede de segurança para texto de nota do Radar em que as fontes vieram coladas no fim ("... Fontes: A (7/12) https://... ; B ...").
 * Devolve o texto limpo e as fontes separadas. Sem "Fontes:" no fim, devolve o texto como está.
 */
export function extractTrailingSources(text) {
  const raw = String(text == null ? "" : text).trim();
  const m = raw.match(/^([\s\S]*?)\s*\bFontes?\s*:\s*([\s\S]+)$/);
  if (!m) return { text: raw, fontes: [] };
  return { text: m[1].trim(), fontes: splitSources(m[2]) };
}
