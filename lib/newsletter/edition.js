// Modelo de uma edição do Ponto Cego (guardado em editions.content, JSON).
// Mesmo formato que o antigo js/data.js usava.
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

/** Garante que o JSON tem todas as chaves (edições antigas ou rascunhos incompletos não quebram a tela). */
export function normalizeContent(c) {
  const base = EMPTY_CONTENT();
  const x = c && typeof c === "object" ? c : {};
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
