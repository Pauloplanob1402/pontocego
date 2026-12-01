// Cria um novo administrador (e-mail + nome) e já envia o link para ele criar a própria senha.
import crypto from "crypto";
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { sendAdminPasswordResetEmail } from "../../../lib/auth/passwordReset";
import { EMAIL_RE, cleanEmail, cleanName } from "../../../lib/subscribers";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const email = cleanEmail(req.body?.email);
  const nome = cleanName(req.body?.nome);
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "E-mail inválido." });

  const admin = createAdminClient();
  const { data: existing } = await admin.from("profiles").select("id, role").ilike("email", email).maybeSingle();
  if (existing?.role === "admin") return res.status(409).json({ error: "Esse e-mail já é administrador." });

  const { data: created, error } = await admin.auth.admin.createUser({
    email, email_confirm: true, password: crypto.randomBytes(24).toString("base64url"), // senha aleatória: a pessoa cria a dela pelo link
  });
  if (error || !created?.user) return res.status(400).json({ error: "Não foi possível criar o acesso: " + (error?.message || "erro desconhecido") + ". Se o e-mail já existe no Supabase Auth, crie o perfil à mão (README)." });

  const { error: pErr } = await admin.from("profiles").upsert({ id: created.user.id, email, nome, role: "admin" });
  if (pErr) return res.status(500).json({ error: pErr.message });

  try { await sendAdminPasswordResetEmail(email); } catch (err) { console.error("Link de senha falhou:", err.message); return res.status(200).json({ ok: true, aviso: "Administrador criado, mas o e-mail não saiu. Use \"Enviar link de nova senha\"." }); }
  return res.status(200).json({ ok: true });
}
