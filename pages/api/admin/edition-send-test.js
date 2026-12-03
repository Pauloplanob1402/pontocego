// Envia a edição SALVA como teste para um e-mail (não usa a lista nem campanha).
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { buildEditionEmailHtml } from "../../../lib/newsletter/emailTemplate";
import { sendTransactionalEmail } from "../../../lib/email/provider";
import { EMAIL_RE, cleanEmail } from "../../../lib/subscribers";
import { explainEmailError } from "../../../lib/email/diagnose";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const { id } = req.body || {};
  const toEmail = cleanEmail(req.body?.toEmail) || auth.profile.email;
  if (!id) return res.status(400).json({ error: "Salve a edição antes de enviar o teste." });
  if (!EMAIL_RE.test(toEmail)) return res.status(400).json({ error: "E-mail de destino inválido." });

  const { data: ed } = await createAdminClient().from("editions").select("*").eq("id", id).maybeSingle();
  if (!ed) return res.status(404).json({ error: "Edição não encontrada." });

  try {
    await sendTransactionalEmail({ toEmail, subject: `[TESTE] ${ed.subject}`, htmlContent: buildEditionEmailHtml(ed, { test: true }) });
    return res.status(200).json({ ok: true, toEmail });
  } catch (err) {
    console.error("Erro no envio de teste:", err.message);
    return res.status(502).json({ error: (explainEmailError(err.message) || "O provedor de e-mail recusou o envio.") + " [" + err.message.slice(0, 300) + "]" });
  }
}
