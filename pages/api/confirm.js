// Link "Confirmar minha inscrição" do e-mail de confirmação: ativa o leitor e o coloca na lista do provedor de e-mail.
import { createAdminClient } from "../../lib/supabase/adminClient";
import { pushToProvider } from "../../lib/subscribers";
import { sendWelcomeEmail } from "../../lib/email/transactional";
import { markReferralConverted } from "../../lib/referral/convert";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function handler(req, res) {
  const t = String(req.query.t || "");
  if (!UUID.test(t)) return res.redirect(302, "/confirmado?erro=1");

  const admin = createAdminClient();
  const { data: sub } = await admin.from("subscribers").select("*").eq("token", t).maybeSingle();
  if (!sub) return res.redirect(302, "/confirmado?erro=1");
  if (sub.status === "active") return res.redirect(302, "/confirmado");
  if (sub.status === "bounced") return res.redirect(302, "/confirmado?erro=1");

  const nowIso = new Date().toISOString();
  const { data: active, error } = await admin.from("subscribers")
    .update({ status: "active", confirmed_at: nowIso, unsubscribed_at: null }).eq("id", sub.id).select("*").single();
  if (error) { console.error("Erro ao confirmar:", error.message); return res.redirect(302, "/confirmado?erro=1"); }

  await pushToProvider(active);
  try { await markReferralConverted(admin, active.email); } catch (err) { console.error("Conversão de indicação falhou:", err.message); }
  try { await sendWelcomeEmail({ email: active.email, nome: active.nome }); } catch (err) { console.error("Boas-vindas falhou:", err.message); }
  return res.redirect(302, "/confirmado");
}
