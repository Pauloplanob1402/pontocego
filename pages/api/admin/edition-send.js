// Dispara a edição AGORA para todos os assinantes ativos (campanha no provedor de e-mail).
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { dispatchEditionNow } from "../../../lib/newsletter/dispatch";

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const { id, resend } = req.body || {};
  if (!id) return res.status(400).json({ error: "Edição não informada." });

  const admin = createAdminClient();
  const { data: ed } = await admin.from("editions").select("status").eq("id", id).maybeSingle();
  if (!ed) return res.status(404).json({ error: "Edição não encontrada." });
  if (ed.status === "sending") return res.status(409).json({ error: "Esta edição já está sendo enviada." });
  if (ed.status === "sent" && !resend) return res.status(409).json({ error: "Esta edição já foi enviada. Para enviar de novo (todos recebem outra vez), confirme o reenvio." });

  try {
    const r = await dispatchEditionNow(id);
    return res.status(200).json({ ok: true, recipientCount: r.recipientCount });
  } catch (err) {
    console.error("Erro no envio:", err.message);
    return res.status(502).json({ error: err.message });
  }
}
