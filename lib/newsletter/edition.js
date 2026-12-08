// Modelo de uma edição do Ponto Cego (guardado em editions.content, JSON).
// Mesmo formato que o antigo js/data.js usava.
import { sanitizeHtml, htmlToText, splitSources, extractTrailingSources } from "./html";

const WORDS_PER_MIN = 200;

export const EMPTY_CONTENT = () => ({
  readMin: 6,
  tags: ["comportamento"],
  title: "",
  pontoCego: "",
  espelho: { texto: "", sub: "" },
  citacao: { frase: "", autor: "", fonte: "" },
  angulo: {
    tag: "Comportamento", titulo: "", dek: "", autor: "Redação Ponto Cego",
    corpo: [{ t: "p", x: "" }], ideiaChave: "", paraLevar: "", fontes: [],
  },
  radar: [0, 1, 2].map(() => ({ tag: "", titulo: "", texto: "", fontes: [] })),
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

/** Uma nota do Radar tem Título, Tema, Texto e Fontes (o campo antigo "pontoCego" só existe em edições antigas e continua sendo exibido). Edições antigas traziam as fontes coladas no fim do Texto/Ponto cego:
 *  aqui elas são separadas para o campo próprio (o leitor vê o texto limpo e as fontes clicáveis). */
function normalizeNota(n) {
  const out = { ...n, fontes: splitSources(n.fontes) };
  for (const k of ["texto", "pontoCego"]) {
    const r = extractTrailingSources(out[k]);
    if (r.fontes.length) { out[k] = r.text; out.fontes = [...out.fontes, ...r.fontes]; }
  }
  return out;
}

/** Rascunho salvo com a citação inteira dentro do Espelho do Dia (colado numa versão que não a conhecia): separa de volta. */
const CITA_NO_ESPELHO = /^([\s\S]*?)\s*(?:#+\s*)?(?:CITAÇÃO DO DIA\s*)?Frase:\s*([\s\S]*?)\s*Autor:\s*([\s\S]*?)\s*Fonte:\s*([\s\S]*?)\s*$/;
function resgatarCitacao(x) {
  if (String(x.citacao?.frase || "").trim()) return x;
  for (const k of ["sub", "texto"]) {
    const m = String(x.espelho?.[k] || "").match(CITA_NO_ESPELHO);
    if (m) return { ...x, espelho: { ...x.espelho, [k]: m[1].trim() }, citacao: { frase: m[2].replace(/^["“”\s]+|["“”\s]+$/g, ""), autor: m[3], fonte: m[4] } };
  }
  return x;
}

/** Garante que o JSON tem todas as chaves (edições antigas ou rascunhos incompletos não quebram a tela). */
export function normalizeContent(c) {
  const base = EMPTY_CONTENT();
  let x = c && typeof c === "object" ? c : {};
  if (x.format !== "livre") x = resgatarCitacao(x);
  if (x.format === "livre") {
    const l = EMPTY_LIVRE();
    return { ...l, ...x, tags: Array.isArray(x.tags) ? x.tags : l.tags, fontes: Array.isArray(x.fontes) ? x.fontes : [], html: String(x.html || ""), angulo: { ...l.angulo, ...(x.angulo || {}) } };
  }
  const radar = Array.isArray(x.radar) ? x.radar : [];
  return {
    ...base, ...x,
    tags: Array.isArray(x.tags) ? x.tags : base.tags,
    espelho: { ...base.espelho, ...(x.espelho || {}) },
    citacao: { ...base.citacao, ...(x.citacao || {}) },
    angulo: {
      ...base.angulo, ...(x.angulo || {}),
      corpo: Array.isArray(x.angulo?.corpo) && x.angulo.corpo.length ? x.angulo.corpo : base.angulo.corpo,
      fontes: Array.isArray(x.angulo?.fontes) ? x.angulo.fontes : [],
    },
    radar: base.radar.map((b, i) => normalizeNota({ ...b, ...(radar[i] || {}) })),
    foraDeSerie: { ...base.foraDeSerie, ...(x.foraDeSerie || {}) },
    pausa: { ...base.pausa, ...(x.pausa || {}), indicacao: { ...base.pausa.indicacao, ...(x.pausa?.indicacao || {}) } },
  };
}

/** Confere uma nota do Radar campo a campo, com mensagem que diz EXATAMENTE o que está errado.
 *  Pega o erro clássico de campos deslocados (fonte no lugar do título, título dentro do texto). */
export function radarProblems(r, n) {
  const m = [];
  const t = String(r.titulo || "").trim(), x = String(r.texto || "").trim();
  const nome = `No Radar, nota ${n}`;
  if (!t) m.push(`${nome}: falta o título`);
  else if (/^fontes?\s*:/i.test(t) || /https?:\/\//i.test(t) || /\(\d{1,2}\/\d{1,2}(\/\d{2,4})?\)/.test(t)) m.push(`${nome}: o título parece ser uma fonte (“${t.slice(0, 40)}…”)`);
  else if (t.length > 140) m.push(`${nome}: o título está longo demais, parece texto no lugar errado`);
  if (!x) m.push(`${nome}: falta o texto`);
  if (!String(r.tag || "").trim()) m.push(`${nome}: falta o tema`);
  return m;
}

/** O Radar é geográfico: "Brasil" (notícia daqui) ou "Mundo" (de fora), e sempre há pelo menos uma manchete brasileira. */
export const TEMAS_RADAR = ["Brasil", "Mundo"];
export function radarGeoProblems(radar) {
  const tags = (radar || []).map((r) => String(r.tag || "").trim());
  const m = [];
  tags.forEach((t, i) => { if (t && !TEMAS_RADAR.includes(t)) m.push(`No Radar, nota ${i + 1}: o tema é “${t}”; no Radar use Brasil (notícia daqui) ou Mundo (de fora)`); });
  if (tags.some(Boolean) && !tags.includes("Brasil")) m.push("No Radar: falta a manchete do Brasil (pelo menos uma nota com o tema Brasil)");
  return m;
}

/** Recado da IA para quem edita ("substitua o trecho...", "exigida pelo prompt"). Nunca pode chegar ao leitor. */
const AI_CHATTER = [
  /\b(exigid|pedid|solicitad|previst)[oa]s?\s+(pelo|no)\s+prompt\b/i,
  /^\s*(no|para o)\s+trecho do corte\b/i,
  /\bsubstitua\s+(a|o)\s+(passagem|trecho|par[aá]grafo|abertura|bloco)[^.\n]{0,40}\bpor\s+(est[ae]|ess[ae])\b/i,
  /^\s*(claro|certo|perfeito|[oó]timo)[,!.:]\s+(aqui|segue)\b/i,
  /^\s*(aqui est[aá]|segue|abaixo est[aá])\s+(a|o)\s+(edi[cç][aã]o|texto|vers[aã]o)\s+(revisad|corrigid|ajustad|atualizad|complet|final|reescrit)/i,
  /^\s*se (voc[eê] )?(quiser|preferir), (eu )?posso\s+(ajustar|reescrever|gerar|preparar|encurtar|adaptar)/i,
];
export const isAiChatter = (line) => AI_CHATTER.some((re) => re.test(String(line || "")));

const FONTE_URL = /https?:\/\/\S+/i;

/** Toda fonte precisa de link clicável para o leitor. Mensagens dizem qual fonte e onde. */
export function fontesProblems(c) {
  const x = normalizeContent(c);
  const m = [];
  const lista = (arr) => (arr || []).map((f) => String(f || "").trim()).filter(Boolean);
  const chk = (arr, onde) => {
    const l = lista(arr);
    if (!l.length) m.push(`${onde}: falta a fonte`);
    l.forEach((f) => { if (!FONTE_URL.test(f)) m.push(`${onde}: a fonte “${f.slice(0, 60)}” está sem link`); });
  };
  chk(x.angulo.fontes, "Ponto Cego");
  x.radar.forEach((r, i) => chk(r.fontes, `No Radar, nota ${i + 1}`));
  chk(splitSources(x.foraDeSerie.fonte), "Desfecho");
  if (String(x.citacao.frase || "").trim()) chk(splitSources(x.citacao.fonte), "Citação do dia"); // citação sem link não sai: quase sempre é falsa
  return m;
}

/** Rótulo de outro campo dentro de um valor (ex.: "Tema:" no meio do texto) = conteúdo no campo errado. */
const LEAK_LABEL = /(^|\n)\s*(?:#+\s*)?(tema|texto|t[ií]tulo|ponto cego|descoberta|fontes?|autor|linha fina|ideia-chave|para levar hoje|para aplicar agora|legenda|conversa|pergunta|apoio|por que|tipo|n[úu]mero|assunto|nota\s*\d)\s*:/i;
const LEAK_SECAO = /(^|\n)\s*#?\s*(espelho do dia|ponto cego|[âa]ngulo morto|no radar|fora de s[ée]rie|a pausa|(?:o )?desfecho do ponto cego|cita[cç][aã]o do dia)\s*(\n|$)/i;
export function leakProblems(c) {
  const x = normalizeContent(c);
  const m = [];
  const chk = (v, onde) => {
    const t = String(v == null ? "" : v);
    if (t.split("\n").some(isAiChatter)) return m.push(`${onde}: tem um recado da IA para o editor (“${t.slice(0, 50)}…”). Apague antes de enviar`);
    const a = t.match(LEAK_LABEL);
    if (a) return m.push(`${onde}: tem o rótulo “${a[2]}:” dentro, parece conteúdo de outro campo`);
    if (LEAK_SECAO.test(t)) m.push(`${onde}: tem o nome de uma seção dentro, parece conteúdo de outro campo`);
  };
  chk(x.title, "Título da edição"); chk(x.pontoCego, "Descoberta");
  chk(x.espelho.texto, "Espelho do Dia: pergunta"); chk(x.espelho.sub, "Espelho do Dia: apoio");
  ["frase", "autor", "fonte"].forEach((k) => chk(x.citacao[k], `Citação do dia: ${k}`));
  const A = x.angulo;
  ["tag", "titulo", "dek", "autor", "ideiaChave", "paraLevar"].forEach((k) => chk(A[k], `Ponto Cego: ${k}`));
  (A.corpo || []).forEach((b, i) => chk(b.x, `Ponto Cego: bloco ${i + 1} do texto`));
  (A.fontes || []).forEach((f, i) => chk(f, `Ponto Cego: fonte ${i + 1}`));
  x.radar.forEach((r, i) => ["tag", "titulo", "texto", "pontoCego"].forEach((k) => chk(r[k], `No Radar, nota ${i + 1}: ${k}`)));
  const F = x.foraDeSerie;
  ["numero", "legenda", "titulo", "texto", "conversa", "fonte"].forEach((k) => chk(F[k], `Desfecho: ${k}`));
  const P = x.pausa;
  chk(P.texto, "A Pausa: texto"); chk(P.pergunta, "A Pausa: pergunta");
  ["tipo", "titulo", "autor", "porque"].forEach((k) => chk(P.indicacao[k], `A Pausa: indicação (${k})`));
  return m;
}

/** Lista o que falta para a edição poder ser enviada/publicada. Vazio = ok. */
export function missingFields(c, opts = {}) {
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
  need(x.pontoCego, "Descoberta (frase do topo)");
  need(x.espelho.texto, "Espelho do Dia: pergunta");
  if (String(x.citacao.frase || "").trim()) need(x.citacao.autor, "Citação do dia: autor");
  need(x.angulo.tag, "Ponto Cego: tema");
  need(x.angulo.titulo, "Ponto Cego: título");
  need(x.angulo.dek, "Ponto Cego: linha fina");
  if (!x.angulo.corpo.some((b) => b.t === "p" && String(b.x || "").trim())) m.push("Ponto Cego: pelo menos um parágrafo");
  need(x.angulo.ideiaChave, "Ponto Cego: ideia-chave");
  need(x.angulo.paraLevar, "Ponto Cego: para aplicar agora");
  x.radar.forEach((r, i) => m.push(...radarProblems(r, i + 1)));
  if (!opts.skipLinks) m.push(...radarGeoProblems(x.radar)); // edições já enviadas mantêm os temas antigos
  need(x.foraDeSerie.numero, "Desfecho: número");
  need(x.foraDeSerie.titulo, "Desfecho: título");
  need(x.pausa.texto, "A Pausa: texto");
  need(x.pausa.indicacao.titulo, "A Pausa: indicação");
  need(x.pausa.pergunta, "A Pausa: pergunta");
  m.push(...leakProblems(x));
  if (!opts.skipLinks) m.push(...fontesProblems(x)); // edições já enviadas (antigas) não são barradas por falta de link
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
