// Ações simples sobre uma edição: publish / unpublish (site), unschedule, delete.
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { missingFields } from "../../../lib/newsletter/edition";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const { id, action } = req.body || {};
  const admin = createAdminClient();
  const { data: ed } = await admin.from("editions").select("id, status, content, published").eq("id", id || "").maybeSingle();
  if (!ed) return res.status(404).json({ error: "Edição não encontrada." });

  if (action === "publish") {
    const falta = missingFields(ed.content);
    if (falta.length) return res.status(400).json({ error: "A edição está incompleta: " + falta.join("; ") + "." });
    await admin.from("editions").update({ published: true }).eq("id", id);
  } else if (action === "unpublish") {
    await admin.from("editions").update({ published: false }).eq("id", id);
  } else if (action === "unschedule") {
    if (ed.status !== "scheduled") return res.status(409).json({ error: "Esta edição não está agendada." });
    await admin.from("editions").update({ status: "draft", scheduled_at: null }).eq("id", id);
  } else if (action === "delete") {
    if (ed.status === "sent" || ed.status === "sending") return res.status(409).json({ error: "Edição já enviada não pode ser apagada. Use \"Tirar do site\"." });
    await admin.from("editions").delete().eq("id", id);
  } else {
    return res.status(400).json({ error: "Ação inválida." });
  }
  return res.status(200).json({ ok: true });
}
