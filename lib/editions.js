// Leitura das edições PUBLICADAS para o site público (server-side).
// Se o Supabase ainda não estiver configurado (ou falhar), cai na edição piloto embutida em data/edicao-001.json,
// assim o site abre mesmo antes de você configurar o banco.
import { createAdminClient } from "./supabase/adminClient";
import { toPublicEdition } from "./newsletter/edition";
import piloto from "../data/edicao-001.json";

const FALLBACK = () => [toPublicEdition({ number: piloto.id, edition_date: piloto.date, is_pilot: true, content: piloto })];

const COLS = "number, edition_date, is_pilot, content";

/** Edições publicadas, da mais nova para a mais antiga. `limit` evita baixar o arquivo inteiro (ex.: a home só usa 4). */
export async function getPublished({ limit } = {}) {
  try {
    let q = createAdminClient().from("editions").select(COLS)
      .eq("published", true).order("edition_date", { ascending: false }).order("number", { ascending: false });
    if (limit) q = q.limit(limit);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    if (!data || !data.length) return [];
    return data.map(toPublicEdition);
  } catch (err) {
    console.error("getPublished: usando a edição piloto embutida —", err.message);
    return FALLBACK();
  }
}

/**
 * Página de uma edição: busca SÓ a edição pedida e as duas vizinhas (anterior e próxima), em vez de baixar todas.
 * Ordem do site: data e depois número, da mais nova para a mais antiga.
 * @returns {Promise<{ edition, isLatest, prev, next } | null>}
 */
export async function getEditionPage(numero) {
  try {
    const db = createAdminClient();
    const { data: row, error } = await db.from("editions").select(COLS).eq("published", true).eq("number", String(numero)).maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return null;
    const d = String(row.edition_date).slice(0, 10), n = row.number;
    const [older, newer] = await Promise.all([
      db.from("editions").select(COLS).eq("published", true).or(`edition_date.lt.${d},and(edition_date.eq.${d},number.lt.${n})`)
        .order("edition_date", { ascending: false }).order("number", { ascending: false }).limit(1),
      db.from("editions").select(COLS).eq("published", true).or(`edition_date.gt.${d},and(edition_date.eq.${d},number.gt.${n})`)
        .order("edition_date", { ascending: true }).order("number", { ascending: true }).limit(1),
    ]);
    const prev = older.data && older.data[0] ? toPublicEdition(older.data[0]) : null;
    const next = newer.data && newer.data[0] ? toPublicEdition(newer.data[0]) : null;
    return { edition: toPublicEdition(row), isLatest: !next, prev, next };
  } catch (err) {
    console.error("getEditionPage: lendo pela lista completa —", err.message);
    const all = await getPublished();
    const i = all.findIndex((e) => e.id === String(numero));
    if (i < 0) return null;
    return { edition: all[i], isLatest: i === 0, prev: all[i + 1] || null, next: all[i - 1] || null };
  }
}

/** Uma edição publicada pelo número, completa (usada só por /api/leitura, depois de checar o assinante). */
export async function getEditionByNumber(numero) {
  try {
    const { data, error } = await createAdminClient().from("editions").select(COLS).eq("published", true).eq("number", String(numero)).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? toPublicEdition(data) : null;
  } catch (err) {
    console.error("getEditionByNumber:", err.message);
    const all = await getPublished();
    return all.find((e) => e.id === String(numero)) || null;
  }
}

/**
 * Categoria principal da edição: UMA só, a da história principal — nunca a do Radar.
 * As edições 004–014 foram etiquetadas com os temas do Radar (quase todas "Política");
 * o mapa abaixo corrige a exibição e o filtro sem mexer no banco. Edições novas já
 * nascem com uma categoria só (parser e painel). Datas: vêm de editions.edition_date;
 * se estiverem iguais no banco, a correção é no painel, edição por edição.
 */
const CATEGORIA_POR_NUMERO = {
  "004": ["tecnologia", "Tecnologia/Negócios"],
  "005": ["comportamento", "Comportamento/Sociabilidade"],
  "006": ["cultura", "Cultura/Esporte"],
  "007": ["mundo", "Mundo/Meio ambiente"],
  "008": ["comportamento", "Comportamento/Cognição"],
  "009": ["negocios", "Negócios"],
  "010": ["comportamento", "Comportamento/Saúde e trabalho"],
  "011": ["comportamento", "Comportamento/Hábitos"],
  "012": ["comportamento", "Comportamento/Família"],
  "013": ["comportamento", "Comportamento/Aprendizagem"],
  "014": ["comportamento", "Comportamento/Finanças pessoais"],
};
export function categoriaPrincipal(e) {
  const fixa = CATEGORIA_POR_NUMERO[String(e.id)];
  if (fixa) return { id: fixa[0], nome: fixa[1] };
  const id = (e.tags || [])[0] || "comportamento";
  return { id, nome: null }; // nome null = usa o nome do tema
}

/** Resumo para cartões do arquivo (sem o texto completo). */
export function toCard(e) {
  const cat = categoriaPrincipal(e);
  return { id: e.id, date: e.date, readMin: e.readMin, tags: [cat.id], categoria: cat.nome, title: e.title || e.angulo.titulo, pontoCego: e.pontoCego, espelho: (e.espelho && e.espelho.texto) || "" };
}

export function cacheHeaders(res) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
}
