// Regras de cadastro de leitores, usadas pelo formulário do site e pelo admin.
import { createAdminClient } from "./supabase/adminClient";
import { upsertContact, removeContact } from "./email/provider";
import { sendConfirmationEmail, sendWelcomeEmail } from "./email/transactional";
import { markReferralConverted } from "./referral/convert";
import { cleanName, isValidName, firstName } from "./names";

export { cleanName, isValidName, firstName };

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const doubleOptin = () => String(process.env.DOUBLE_OPTIN || "true").trim().toLowerCase() !== "false";

export function cleanEmail(v) { return String(v || "").trim().toLowerCase(); }

/** Coloca o leitor na lista do provedor de e-mail (não deixa um erro dele travar o cadastro). */
export async function pushToProvider(sub) {
  try { await upsertContact({ email: sub.email, nome: sub.nome, token: sub.token }); return true; }
  catch (err) { console.error("Provedor upsertContact falhou:", err.message); return false; }
}
export async function pullFromProvider(email) {
  try { await removeContact(email); return true; }
  catch (err) { console.error("Provedor removeContact falhou:", err.message); return false; }
}

/**
 * Cadastro vindo do site. Responde sempre igual para quem chama (não revela se o e-mail já existia).
 * @returns {Promise<{ pending: boolean }>}
 */
export async function subscribeFromSite({ email, nome, next = "" }) {
  const admin = createAdminClient();
  const dopt = doubleOptin();
  const nowIso = new Date().toISOString();

  const { data: existing } = await admin.from("subscribers").select("*").eq("email", email).maybeSingle();

  if (existing?.status === "active") {
    // Leitor antigo sem nome: aproveita o novo cadastro para completar (não revela nada a quem chama).
    if (nome && !existing.nome) {
      const { data } = await admin.from("subscribers").update({ nome }).eq("id", existing.id).select("*").single();
      if (data) await pushToProvider(data);
    }
    return { pending: false, existing: true, token: existing.token, nome: existing.nome || nome };
  }
  if (existing?.status === "bounced") return { pending: dopt }; // e-mail inválido/spam: não reativa sozinho

  let sub = existing;
  if (!sub) {
    const { data, error } = await admin.from("subscribers")
      .insert({ email, nome, status: dopt ? "pending" : "active", source: "site", consent_at: nowIso, confirmed_at: dopt ? null : nowIso })
      .select("*").single();
    if (error) throw new Error(error.message);
    sub = data;
  } else {
    // pending (reenvia confirmação) ou unsubscribed (volta com novo consentimento)
    const patch = { status: dopt ? "pending" : "active", consent_at: nowIso, unsubscribed_at: null, confirmed_at: dopt ? null : nowIso };
    if (nome) patch.nome = nome;
    const { data, error } = await admin.from("subscribers").update(patch).eq("id", existing.id).select("*").single();
    if (error) throw new Error(error.message);
    sub = data;
  }

  if (dopt) {
    await sendConfirmationEmail({ email: sub.email, nome: sub.nome, token: sub.token, next });
    return { pending: true };
  }
  await pushToProvider(sub);
  try { await markReferralConverted(admin, sub.email); } catch (err) { console.error("Conversão de indicação falhou:", err.message); }
  try { await sendWelcomeEmail({ email: sub.email, nome: sub.nome }); } catch (err) { console.error("Boas-vindas falhou:", err.message); }
  return { pending: false, created: true, token: sub.token };
}
