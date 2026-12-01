// Leitura das edições PUBLICADAS para o site público (server-side).
// Se o Supabase ainda não estiver configurado (ou falhar), cai na edição piloto embutida em data/edicao-001.json,
// assim o site abre mesmo antes de você configurar o banco.
import { createAdminClient } from "./supabase/adminClient";
import { toPublicEdition } from "./newsletter/edition";
import piloto from "../data/edicao-001.json";

const FALLBACK = () => [toPublicEdition({ number: piloto.id, edition_date: piloto.date, is_pilot: true, content: piloto })];

export async function getPublished() {
  try {
    const { data, error } = await createAdminClient().from("editions").select("number, edition_date, is_pilot, content")
      .eq("published", true).order("edition_date", { ascending: false }).order("number", { ascending: false });
    if (error) throw new Error(error.message);
    if (!data || !data.length) return [];
    return data.map(toPublicEdition);
  } catch (err) {
    console.error("getPublished: usando a edição piloto embutida —", err.message);
    return FALLBACK();
  }
}

export async function getPublishedByNumber(numero) {
  const all = await getPublished();
  return all.find((e) => e.id === String(numero)) || null;
}

/** Resumo para cartões do arquivo (sem o texto completo). */
export function toCard(e) {
  return { id: e.id, date: e.date, readMin: e.readMin, tags: e.tags, title: e.title || e.angulo.titulo, pontoCego: e.pontoCego };
}

export function cacheHeaders(res) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
}
