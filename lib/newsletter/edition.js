// Modelo de uma edição do Ponto Cego (guardado em editions.content, JSON).
// Mesmo formato que o antigo js/data.js usava.
import { sanitizeHtml, htmlToText } from "./html";

const WORDS_PER_MIN = 200;

export const EMPTY_CONTENT = () => ({
  readMin: 6,
  tags: ["comportamento"],
  title: "",
  pontoCego: "",
  espelho: { texto: "", sub: "" },
  angulo: {
    tag: "Comportamento", titulo: "", dek: "", autor: "Redação Ponto Cego",
    corpo: [{ t: "p", x: "" }], ideiaChave: "", paraLevar: "", fontes: [],
  },
  radar: [0, 1, 2].map(() => ({ tag: "", titulo: "", texto: "", pontoCego: "" })),
  foraDeSerie: { numero: "", legenda: "", titulo: "", texto: "", conversa: "", fonte: "" },
  pausa: { texto: "", indicacao: { tipo: "Para ler", titulo: "", autor: "", porque: "" }, pergunta: "" },
});

/** Formato "livre": uma história só, escrita num editor simples (Título, linha fina, texto, ideia que fica). */
export const EMPTY_LIVRE = () => ({
  ...EMPTY_CONTENT(),
  format: "livre", tags: ["comportamento"], title: "", dek: "", tag: "Comportamento", autor: "Redação Ponto Cego",
  html: "", ideia: "", fontes: [], pontoCego: "", readMin: "",
});
export const isLivre = (c) => !!c && c.format === "livre";

/** Limpa o HTML e copia título/tema/linha fina para o formato antigo, para o arquivo e as listas continuarem funcionando. */
export function finalizeLivre(c) {
  const html = sanitizeHtml(c.html);
  const fontes = (Array.isArray(c.fontes) ? c.fontes : []).map((x) => String(x).trim()).filter(Boolean);
  const out = { ...c, format: "livre", html, fontes, pontoCego: String(c.pontoCego || "").trim() || String(c.dek || "").trim() };
  out.angulo = { ...EMPTY_CONTENT().angulo, ...(c.angulo || {}), titulo: c.title, tag: c.tag, dek: c.dek, autor: c.autor, corpo: [{ t: "p", x: htmlToText(html).slice(0, 400) }], fontes };
  const words = htmlToText(html).split(/\s+/).filter(Boolean).length;
  out.readMin = Number(c.readMin) > 0 ? Number(c.readMin) : Math.max(1, Math.round(words / WORDS_PER_MIN));
  return out;
}

/** Garante que o JSON tem todas as chaves (edições antigas ou rascunhos incompletos não quebram a tela). */
export function normalizeContent(c) {
  const base = EMPTY_CONTENT();
  const x = c && typeof c === "object" ? c : {};
  if (x.format === "livre") {
    const l = EMPTY_LIVRE();
    return { ...l, ...x, tags: Array.isArray(x.tags) ? x.tags : l.tags, fontes: Array.isArray(x.fontes) ? x.fontes : [], html: String(x.html || ""), angulo: { ...l.angulo, ...(x.angulo || {}) } };
  }
  const radar = Array.isArray(x.radar) ? x.radar : [];
  return {
    ...base, ...x,
    tags: Array.isArray(x.tags) ? x.tags : base.tags,
    espelho: { ...base.espelho, ...(x.espelho || {}) },
    angulo: {
      ...base.angulo, ...(x.angulo || {}),
      corpo: Array.isArray(x.angulo?.corpo) && x.angulo.corpo.length ? x.angulo.corpo : base.angulo.corpo,
      fontes: Array.isArray(x.angulo?.fontes) ? x.angulo.fontes : [],
    },
    radar: base.radar.map((b, i) => ({ ...b, ...(radar[i] || {}) })),
    foraDeSerie: { ...base.foraDeSerie, ...(x.foraDeSerie || {}) },
    pausa: { ...base.pausa, ...(x.pausa || {}), indicacao: { ...base.pausa.indicacao, ...(x.pausa?.indicacao || {}) } },
  };
}

/** Lista o que falta para a edição poder ser enviada/publicada. Vazio = ok. */
export function missingFields(c) {
  const x = normalizeContent(c);
  const m = [];
  const need = (v, nome) => { if (!String(v || "").trim()) m.push(nome); };
  if (x.format === "livre") {
    need(x.title, "Título");
    need(x.dek, "Linha fina");
    if (!htmlToText(x.html)) m.push("Texto da história");
    return m;
  }
  need(x.title, "Título da edição");
  need(x.pontoCego, "Frase do ponto cego");
  need(x.espelho.texto, "Espelho do Dia: pergunta");
  need(x.angulo.titulo, "Ângulo Morto: título");
  need(x.angulo.dek, "Ângulo Morto: linha fina");
  if (!x.angulo.corpo.some((b) => b.t === "p" && String(b.x || "").trim())) m.push("Ângulo Morto: pelo menos um parágrafo");
  need(x.angulo.ideiaChave, "Ângulo Morto: ideia-chave");
  need(x.angulo.paraLevar, "Ângulo Morto: para levar hoje");
  x.radar.forEach((r, i) => { if (!String(r.titulo || "").trim() || !String(r.texto || "").trim()) m.push(`No Radar: nota ${i + 1} incompleta`); });
  need(x.foraDeSerie.numero, "Fora de Série: número");
  need(x.foraDeSerie.titulo, "Fora de Série: título");
  need(x.pausa.texto, "A Pausa: texto");
  need(x.pausa.indicacao.titulo, "A Pausa: indicação");
  need(x.pausa.pergunta, "A Pausa: pergunta");
  return m;
}

/** Minutos de leitura estimados a partir do texto (usado se o campo estiver vazio). */
export function estimateReadMin(c) {
  const x = normalizeContent(c);
  if (x.format === "livre") return Math.max(1, Math.round(htmlToText(x.html).split(/\s+/).filter(Boolean).length / WORDS_PER_MIN));
  const parts = [x.espelho.texto, x.espelho.sub, x.angulo.dek, ...x.angulo.corpo.map((b) => b.x), x.angulo.ideiaChave, x.angulo.paraLevar,
    ...x.radar.flatMap((r) => [r.texto, r.pontoCego]), x.foraDeSerie.texto, x.foraDeSerie.conversa, x.pausa.texto, x.pausa.indicacao.porque];
  const words = parts.join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MIN));
}

export function readMinOf(c) {
  const n = Number(c?.readMin);
  return Number.isFinite(n) && n > 0 ? n : estimateReadMin(c);
}

/** Linha do banco -> objeto usado pelas telas do site. */
export function toPublicEdition(row) {
  const c = normalizeContent(row.content);
  return { ...c, id: row.number, date: row.edition_date, piloto: !!row.is_pilot, readMin: readMinOf(c), status: "publicada" };
}
