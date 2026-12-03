// Diagnóstico do e-mail (só administrador). POST { sendTo? } -> { mode, domain, checks[] }
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { runEmailDiagnosis } from "../../../lib/email/diagnose";
import { EMAIL_RE, cleanEmail } from "../../../lib/subscribers";

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  const sendTo = cleanEmail(req.body?.sendTo);
  if (sendTo && !EMAIL_RE.test(sendTo)) return res.status(400).json({ error: "E-mail de destino inválido." });
  try {
    return res.status(200).json(await runEmailDiagnosis({ sendTo: sendTo || undefined }));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
