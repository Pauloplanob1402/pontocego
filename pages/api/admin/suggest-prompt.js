// "Sugerir assunto" / "Sugerir livro": devolve um pedido pronto para colar numa IA, com o histórico das edições.
// POST { kind: "assunto" | "livro", id?: edição aberta (fica fora do histórico), context?: { titulo, tema, pontoCego } }
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { buildSuggestPrompt } from "../../../lib/newsletter/suggest";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const { kind, id, context } = req.body || {};
  if (kind !== "assunto" && kind !== "livro") return res.status(400).json({ error: "Tipo inválido." });

  const { data, error } = await createAdminClient().from("editions").select("id, number, subject, edition_date, content")
    .order("edition_date", { ascending: false }).order("number", { ascending: false }).limit(150);
  if (error) return res.status(500).json({ error: "Não consegui ler o histórico de edições." });

  const rows = (data || []).filter((r) => !id || r.id !== id);
  const ctx = context && typeof context === "object" ? { titulo: context.titulo, tema: context.tema, pontoCego: context.pontoCego, livre: !!context.livre } : {};
  return res.status(200).json({ prompt: buildSuggestPrompt({ kind, rows, context: ctx }), total: rows.length });
}
