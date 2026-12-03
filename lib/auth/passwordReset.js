// Envia ao administrador um e-mail com o botão "Criar nova senha".
// O link é gerado no servidor (Supabase admin.generateLink) e enviado pela Sender,
// sem depender do SMTP do Supabase. Aponta para /admin/redefinir-senha.
import { createAdminClient } from "../supabase/adminClient";
import { sendPasswordLinkEmail, appUrl } from "../email/transactional";

/** Envia o link SOMENTE se o e-mail for de um administrador. @returns {Promise<boolean>} */
export async function sendAdminPasswordResetEmail(email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return false;

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("id, nome, email, role").ilike("email", clean).maybeSingle();
  if (!profile || profile.role !== "admin") return false;

  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email: profile.email });
  if (error) throw error;
  const tokenHash = data?.properties?.hashed_token;
  if (!tokenHash) throw new Error("Supabase não devolveu o token de recuperação.");

  const link = `${appUrl()}/admin/redefinir-senha?token_hash=${encodeURIComponent(tokenHash)}`;
  await sendPasswordLinkEmail({ email: profile.email, nome: profile.nome, link });
  return true;
}
