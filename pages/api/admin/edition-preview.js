// Devolve o HTML do e-mail para a pré-visualização do editor (sem salvar).
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { buildEditionEmailHtml } from "../../../lib/newsletter/emailTemplate";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  const b = req.body || {};
  const html = buildEditionEmailHtml(
    { number: String(b.number || "000"), edition_date: b.edition_date || new Date().toISOString().slice(0, 10), preheader: b.preheader, content: b.content },
    { test: true }
  );
  return res.status(200).json({ html });
}
