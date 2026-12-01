// Baixa os leitores em CSV (precisa do cabeçalho Authorization; a tela de assinantes faz isso).
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";

const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, "\"\"")}"`;

export default async function handler(req, res) {
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  const admin = createAdminClient();
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from("subscribers").select("email, nome, status, source, consent_at, confirmed_at, created_at").order("created_at").range(from, from + 999);
    if (error) return res.status(500).json({ error: error.message });
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const head = "email,nome,status,origem,consentimento,confirmado,cadastro";
  const csv = [head, ...rows.map((r) => [r.email, r.nome, r.status, r.source, r.consent_at, r.confirmed_at, r.created_at].map(q).join(","))].join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=\"leitores-ponto-cego.csv\"");
  return res.status(200).send("\uFEFF" + csv);
}
