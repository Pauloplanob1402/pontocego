// Muro de cadastro grátis ("registration wall"): quem não está na lista lê só o começo da edição, cortado no ponto
// em que a vontade de continuar é maior, e vê o que vem depois (títulos e o número do Fora de Série). O resto do
// texto restante NUNCA vai para o navegador de quem não assinou. As FONTES são públicas de propósito
// (credibilidade conferível sem cadastro); o desfecho e sua fonte continuam fora.
//
// Ponto de corte:
//   1) manual: o texto traz [corte] sozinho em uma linha (ou no meio de um parágrafo), logo depois da frase mais tensa;
//   2) automático: ~130 palavras, terminando numa frase no meio de um parágrafo (nunca no fim da história).
// O marcador [corte] é removido do e-mail e da leitura completa (ver unmark / stripCut).

export const CUT_MARK = "[corte]";
export const TEASER_WORDS = 130;

// Radar é notícia do dia: edições anteriores ao lançamento (10/12/2026) não exibem Radar no arquivo,
// para nenhuma manchete aparecer fora da sua data. A história, as fontes e a Pausa ficam.
export const RADAR_ATE = "2026-12-10";
export const radarVisivel = (e) => !(e && e.date) || String(e.date) >= RADAR_ATE;

const MARK = /\[\s*corte\s*\]/i;
const MARK_ALL = /\s*\[\s*corte\s*\]\s*/gi;
const VOID_TAGS = new Set(["br", "hr", "img", "input", "meta", "link"]);

const countWords = (t) => (String(t || "").trim().match(/\S+/g) || []).length;
const textOf = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Tira o marcador de corte de um texto (e-mail, leitura completa, pré-visualização). */
export const stripCut = (t) => String(t == null ? "" : t).replace(MARK_ALL, " ").replace(/[ \t]{2,}/g, " ").trim();

/** Divide em frases sem lookbehind (roda em qualquer navegador). Mantém a pontuação e fecha aspas junto. */
function sentences(text) {
  const s = String(text || "");
  return s.match(/[^.!?…]+(?:[.!?…]+["”')\]]*)(?:\s+|$)|[^.!?…]+$/g) || [s];
}

/** Pega frases inteiras até passar de `budget` palavras. Sempre devolve pelo menos uma frase. */
function takeSentences(text, budget) {
  const parts = sentences(text);
  let out = "", w = 0, i = 0;
  for (; i < parts.length; i++) {
    out += parts[i]; w += countWords(textOf(parts[i]));
    if (w >= budget) { i++; break; }
  }
  return { text: out.trim(), truncated: i < parts.length };
}

/** Fecha as tags inline que o corte deixou abertas (<strong>, <em>, <a>...). */
function closeTags(html) {
  const stack = [];
  String(html).replace(/<\/?([a-z0-9]+)\b[^>]*?>/gi, (m, tag) => {
    const t = tag.toLowerCase();
    if (VOID_TAGS.has(t) || /\/>$/.test(m)) return m;
    if (m[1] === "/") { const k = stack.lastIndexOf(t); if (k >= 0) stack.splice(k, 1); } else stack.push(t);
    return m;
  });
  return String(html) + stack.reverse().map((t) => `</${t}>`).join("");
}

/** Orçamento de palavras: no máximo `budget`, mas nunca mais de 60% do texto (texto curto também é cortado). */
const budgetFor = (total, budget) => Math.max(Math.min(35, Math.floor(total * 0.5)), Math.min(budget, Math.floor(total * 0.6)));

/**
 * Formato estruturado: corta a lista de blocos { t: "p" | "h" | "quote", x }.
 * @returns {{ blocks: object[], cut: boolean }}
 */
export function cutBlocks(corpo, budget = TEASER_WORDS) {
  const blocks = (Array.isArray(corpo) ? corpo : []).filter((b) => b && String(b.x || "").trim());
  const total = blocks.reduce((n, b) => n + countWords(String(b.x).replace(MARK_ALL, " ")), 0);
  const limit = budgetFor(total, budget);
  const out = [];
  let w = 0, cut = false;
  for (const b of blocks) {
    const x = String(b.x);
    const m = x.match(MARK);
    if (m) { // corte manual: tudo antes do marcador fica; o resto não sai do servidor
      const before = x.slice(0, m.index).trim();
      if (before) out.push({ ...b, x: before });
      cut = true; break;
    }
    if (b.t === "h") { out.push({ ...b }); continue; }
    const remaining = limit - w;
    if (remaining <= 0) { cut = true; break; }
    const n = countWords(x);
    if (n <= remaining) { out.push({ ...b }); w += n; continue; }
    if (b.t === "quote") { cut = true; break; }
    out.push({ ...b, x: takeSentences(x, remaining).text }); // corta no meio do parágrafo, no fim de uma frase
    cut = true; break;
  }
  while (out.length && out[out.length - 1].t === "h") out.pop(); // subtítulo pendurado no fim não fica
  if (!out.length && blocks[0]) out.push({ ...blocks[0], x: takeSentences(String(blocks[0].x).replace(MARK_ALL, " "), limit).text });
  return { blocks: out, cut: cut || out.length < blocks.length };
}

/** Formato livre (HTML já limpo por sanitizeHtml): mesma regra, em blocos de nível superior. */
export function cutHtml(html, budget = TEASER_WORDS) {
  const chunks = String(html || "").match(/<(p|h[1-6]|ul|ol|blockquote)\b[^>]*>[\s\S]*?<\/\1>/gi) || [];
  const total = chunks.reduce((n, c) => n + countWords(textOf(c).replace(MARK_ALL, " ")), 0);
  const limit = budgetFor(total, budget);
  const out = [];
  let w = 0, cut = false;
  for (const c of chunks) {
    const tag = (c.match(/^<([a-z0-9]+)/i) || [])[1].toLowerCase();
    const m = c.match(MARK);
    if (m) {
      if (tag === "p") {
        const open = (c.match(/^<p\b[^>]*>/i) || [""])[0];
        const inner = c.slice(open.length, m.index).trim();
        if (textOf(inner)) out.push(`<p>${closeTags(inner)}</p>`);
      }
      cut = true; break;
    }
    if (/^h[1-6]$/.test(tag)) { out.push(c); continue; }
    const remaining = limit - w;
    if (remaining <= 0) { cut = true; break; }
    const n = countWords(textOf(c));
    if (n <= remaining) { out.push(c); w += n; continue; }
    if (tag !== "p") { cut = true; break; }
    const inner = c.replace(/^<p\b[^>]*>/i, "").replace(/<\/p>$/i, "");
    out.push(`<p>${closeTags(takeSentences(inner, remaining).text)}</p>`);
    cut = true; break;
  }
  while (out.length && /^<h[1-6]\b/i.test(out[out.length - 1])) out.pop();
  if (!out.length && chunks[0]) out.push(chunks[0]);
  return { html: out.join("\n"), cut: cut || out.length < chunks.length };
}

/** Edição completa sem o marcador [corte] (leitura do assinante e e-mail). */
export function unmark(e) {
  if (!e) return e;
  const radar = radarVisivel(e) ? e.radar : [];
  if (e.format === "livre") {
    return { ...e, radar, html: String(e.html || "").replace(MARK_ALL, " ").replace(/<p>\s*<\/p>/gi, "") };
  }
  const a = e.angulo || {};
  return { ...e, radar, angulo: { ...a, corpo: (a.corpo || []).map((b) => ({ ...b, x: stripCut(b.x) })).filter((b) => String(b.x || "").trim()) } };
}

/**
 * Versão pública (sem assinatura) de uma edição. Monta o objeto do zero, só com campos liberados: nada do texto
 * restante, da ideia-chave, do desfecho ou da Pausa vai junto. Fontes da história e do Radar ficam
 * públicas para qualquer leitor conferir, sem entregar a resolução.
 */
export function teaserOf(e) {
  const a = e.angulo || {};
  const f = e.foraDeSerie || {};
  const i = (e.pausa && e.pausa.indicacao) || {};
  const livre = e.format === "livre";
  const base = {
    id: e.id, date: e.date, piloto: !!e.piloto, readMin: e.readMin, status: e.status, tags: e.tags || [],
    format: livre ? "livre" : undefined, title: e.title || a.titulo || "", tag: livre ? e.tag : (a.tag || e.tag || ""),
    autor: livre ? e.autor : a.autor, dek: livre ? e.dek : a.dek, pontoCego: e.pontoCego || "",
    locked: true, restamMin: Math.max(1, (Number(e.readMin) || 4) - 1),
  };
  const fontesPublicas = (a.fontes || []).filter(Boolean);
  const vazioAngulo = { tag: base.tag, titulo: base.title, dek: base.dek || "", autor: base.autor || "", corpo: [], ideiaChave: "", paraLevar: "", fontes: fontesPublicas };
  const vazioFora = { numero: "", legenda: "", titulo: "", texto: "", conversa: "", fonte: "" };
  const vazioPausa = { texto: "", pergunta: "", indicacao: { tipo: "", titulo: "", autor: "", porque: "" } };

  if (livre) {
    const { html } = cutHtml(e.html);
    return { ...base, html, ideia: "", fontes: (e.fontes || []).filter(Boolean), espelho: { texto: "", sub: "" }, angulo: vazioAngulo, radar: [], foraDeSerie: vazioFora, pausa: vazioPausa };
  }
  const { blocks } = cutBlocks(a.corpo);
  return {
    ...base,
    espelho: { texto: (e.espelho && e.espelho.texto) || "", sub: (e.espelho && e.espelho.sub) || "" }, // a pergunta do dia é o aperitivo: fica aberta
    citacao: e.citacao, // a citação fica no topo, aberta
    angulo: { ...vazioAngulo, corpo: blocks },
    radar: radarVisivel(e) ? (e.radar || []).map((r) => ({ tag: r.tag || "", titulo: r.titulo || "", texto: "", fontes: (r.fontes || []).filter(Boolean) })) : [], // títulos + fontes públicas; arquivo antigo sem Radar
    foraDeSerie: { ...vazioFora, numero: f.numero || "", legenda: f.legenda || "" },                              // só o número e a legenda
    pausa: { ...vazioPausa, indicacao: { ...vazioPausa.indicacao, tipo: i.tipo || "" } },
  };
}
