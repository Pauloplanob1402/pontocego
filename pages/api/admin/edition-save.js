// Cria ou atualiza uma edição (rascunho). POST { id?, number, edition_date, subject, preheader, content, is_pilot? }
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { normalizeContent, finalizeLivre } from "../../../lib/newsletter/edition";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const b = req.body || {};
  const number = String(b.number || "").trim();
  if (!/^\d{3,5}$/.test(number)) return res.status(400).json({ error: "O número da edição precisa ter 3 a 5 dígitos (ex.: 002)." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.edition_date || ""))) return res.status(400).json({ error: "Data inválida." });

  let content = normalizeContent(b.content);
  if (content.format === "livre") content = finalizeLivre(content); // limpa o HTML (sem scripts/estilos) antes de gravar
  const subject = String(b.subject || "").trim() || content.title.trim();
  if (!subject) return res.status(400).json({ error: "Preencha o título da edição (ou o assunto do e-mail)." });

  const row = {
    number, edition_date: b.edition_date, subject,
    preheader: String(b.preheader || "").trim() || content.pontoCego || null,
    content, is_pilot: !!b.is_pilot,
  };

  const admin = createAdminClient();
  if (b.id) {
    const { data: cur } = await admin.from("editions").select("status").eq("id", b.id).maybeSingle();
    if (!cur) return res.status(404).json({ error: "Edição não encontrada." });
    if (cur.status === "sending") return res.status(409).json({ error: "Esta edição está sendo enviada agora. Espere terminar." });
    const { data, error } = await admin.from("editions").update(row).eq("id", b.id).select("*").single();
    if (error) return res.status(error.code === "23505" ? 409 : 500).json({ error: error.code === "23505" ? "Já existe uma edição com esse número." : error.message });
    return res.status(200).json({ edition: data });
  }
  const { data, error } = await admin.from("editions").insert({ ...row, created_by: auth.user.id }).select("*").single();
  if (error) return res.status(error.code === "23505" ? 409 : 500).json({ error: error.code === "23505" ? "Já existe uma edição com esse número." : error.message });
  return res.status(200).json({ edition: data });
}
