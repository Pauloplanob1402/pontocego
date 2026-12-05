// Freio simples para rotas que mandam e-mail ("link de acesso"): evita que alguém use o site para encher a caixa
// de outra pessoa. Fica na memória da instância (em serverless cada instância tem a sua), o que já barra o abuso
// comum. Para limite rigoroso e compartilhado, use uma tabela no Supabase ou o Upstash.
const hits = new Map();

/** true se ainda pode; false se passou de `max` usos dentro de `windowMs`. */
export function allow(key, max, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) { hits.set(key, list); return false; }
  list.push(now); hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

export const clientIp = (req) => String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim() || "?";
