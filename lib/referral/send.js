// Indicação: um leitor informa nome + e-mail de alguém e essa pessoa recebe UM convite (a última edição)
// dizendo quem lembrou dela (ou "alguém que tem o seu contato", se o leitor preferiu o mistério).
//
// Base de persuasão: Cialdini (reciprocidade: o convite vem antes de qualquer pedido; afinidade e
// prova social: o convite vem de alguém que o amigo conhece) e Joe Girard (o leitor satisfeito é o
// melhor vendedor: o gesto leva 10 segundos e quem indica é agradecido quando o amigo entra).
import { buildEditionEmailHtml } from "../newsletter/emailTemplate";
import { sendTransactionalEmail } from "../email/provider";
import { site } from "../site";

const primeiroNome = (n) => String(n || "").trim().split(/\s+/)[0] || "";
export const appUrl = () => (process.env.APP_URL || site.url).replace(/\/$/, "");

/** Última edição já enviada aos leitores: é a que vai no convite. */
export async function getLatestSentEdition(admin) {
  const { data } = await admin.from("editions").select("*").eq("status", "sent").order("sent_at", { ascending: false }).limit(1).maybeSingle();
  return data || null;
}

/** Monta assunto + HTML do convite. `anonymous` = o indicador preferiu o mistério. */
export function buildReferralInvite({ edition, friendNome, referrerNome, anonymous, referralId }) {
  const amigo = primeiroNome(friendNome) || "leitor";
  const quem = anonymous ? "" : primeiroNome(referrerNome) || "";
  const quemTxt = quem || "alguém";
  const subject = `${amigo}, ${quemTxt} lembrou de você: ${edition.subject}`;
  const preheader = "Aqui falamos com gente inteligente — e gente inteligente fala de ideias." + (edition.preheader ? " " + edition.preheader : "");
  const htmlContent = buildEditionEmailHtml(
    { ...edition, preheader },
    { courtesy: {
      referrerNome: quem, anonymous: !quem, friendNome,
      joinUrl: `${appUrl()}/assinar`,
      optOutUrl: referralId ? `${appUrl()}/api/referral/optout?r=${encodeURIComponent(referralId)}` : "",
    } }
  );
  return { subject, htmlContent };
}

/** Envia o convite (e-mail avulso, nunca campanha). Lança erro se o provedor recusar. */
export async function sendReferralInvite({ edition, friendNome, friendEmail, referrerNome, anonymous, referralId }) {
  const { subject, htmlContent } = buildReferralInvite({ edition, friendNome, referrerNome, anonymous, referralId });
  return sendTransactionalEmail({ toEmail: friendEmail, toName: friendNome, subject, htmlContent });
}
