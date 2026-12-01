// Admin logado envia o e-mail "Criar nova senha" para um administrador (tela /admin/administradores).
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { sendAdminPasswordResetEmail } from "../../../lib/auth/passwordReset";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: "Informe o e-mail." });
  try {
    const sent = await sendAdminPasswordResetEmail(email);
    if (!sent) return res.status(404).json({ error: "Esse e-mail não é de um administrador." });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Erro em send-password-link:", err.message);
    return res.status(502).json({ error: "Não foi possível enviar o e-mail agora." });
  }
}
