// Indicação: um leitor informa nome + e-mail de um amigo e o amigo recebe UMA edição de cortesia
// com o aviso "enviada através de Fulano, que lembrou de você".
//
// Base de persuasão: Cialdini (reciprocidade: a cortesia vem antes de qualquer pedido; afinidade e
// prova social: o convite vem de alguém que o amigo conhece) e Joe Girard (o leitor satisfeito é o
// melhor vendedor: o gesto leva 10 segundos e quem indica é agradecido quando o amigo entra).
import { buildEditionEmailHtml } from "../newsletter/emailTemplate";
import { sendTransactionalEmail } from "../email/provider";
import { site } from "../site";

const primeiroNome = (n) => String(n || "").trim().split(/\s+/)[0] || "";
export const appUrl = () => (process.env.APP_URL || site.url).replace(/\/$/, "");

/** Última edição já enviada aos leitores: é a que vai de cortesia. */
export async function getLatestSentEdition(admin) {
  const { data } = await admin.from("editions").select("*").eq("status", "sent").order("sent_at", { ascending: false }).limit(1).maybeSingle();
  return data || null;
}

/** Monta assunto + HTML da cortesia. */
export function buildReferralCourtesy({ edition, friendNome, referrerNome }) {
  const amigo = primeiroNome(friendNome) || "leitor";
  const quem = primeiroNome(referrerNome) || "um leitor";
  const subject = `${amigo}, ${quem} lembrou de você: ${edition.subject}`;
  const preheader = `Edição de cortesia, enviada através de ${quem}.${edition.preheader ? " " + edition.preheader : ""}`;
  const htmlContent = buildEditionEmailHtml(
    { ...edition, preheader },
    { courtesy: { referrerNome: quem, friendNome: friendNome, joinUrl: `${appUrl()}/assinar` } }
  );
  return { subject, htmlContent };
}

/** Envia a cortesia ao amigo (e-mail avulso, nunca campanha). Lança erro se o provedor de e-mail recusar. */
export async function sendReferralCourtesy({ edition, friendNome, friendEmail, referrerNome }) {
  const { subject, htmlContent } = buildReferralCourtesy({ edition, friendNome, referrerNome });
  return sendTransactionalEmail({ toEmail: friendEmail, toName: friendNome, subject, htmlContent });
}
