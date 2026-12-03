// Escolha do provedor de e-mail pela variável EMAIL_PROVIDER:
//   "sender" (padrão) | "brevo" | "both" (divide a lista entre os dois para somar os limites grátis; ver dispatch.js).
// As chaves dos dois podem ficar cadastradas na Vercel; para trocar, mude só EMAIL_PROVIDER e faça Redeploy.
// O resto do código importa SEMPRE daqui, nunca de brevo.js/sender.js (exceto dispatch.js no modo "both").
import * as brevo from "./brevo";
import * as sender from "./sender";

export function providerName() {
  const v = String(process.env.EMAIL_PROVIDER || "sender").trim().toLowerCase();
  return v === "brevo" || v === "both" ? v : "sender";
}
/** Módulo de um provedor pelo nome. */
export const getProvider = (name) => (name === "brevo" ? brevo : sender);
// E-mails avulsos e cadastro: no modo "both" tudo usa a Sender (o limite diário do Brevo fica para a campanha).
const impl = () => getProvider(providerName() === "brevo" ? "brevo" : "sender");

/** No modo "both" o leitor só entra na lista de um provedor na hora do envio (dispatch.js decide em qual). */
export const upsertContact = async (args) => (providerName() === "both" ? null : impl().upsertContact(args));
export async function removeContact(email) {
  if (providerName() !== "both") return impl().removeContact(email);
  const results = await Promise.allSettled([
    process.env.BREVO_API_KEY ? brevo.removeContact(email) : null,
    process.env.SENDER_API_KEY && process.env.SENDER_GROUP_ID ? sender.removeContact(email) : null,
  ]);
  const failed = results.find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
  return null;
}
export const sendTransactionalEmail = (args) => impl().sendTransactionalEmail(args);
export const sendCampaignNow = (args) => impl().sendCampaignNow(args);

/** Sincroniza a lista do provedor ativo. Sempre devolve `blocked` (quem cancelou/deu erro; vazio no Brevo, que avisa por webhook). */
export async function syncSubscribers(subscribers) {
  const r = await impl().syncSubscribers(subscribers);
  return { ...r, blocked: r.blocked || [] };
}

/**
 * Quem cancelou/deu erro na Sender (leitura do grupo). Roda mesmo com o Brevo ativo, se a chave da Sender existir,
 * para ninguém que cancelou lá ser recolocado na lista depois de uma troca de provedor.
 */
export async function findBlocked() {
  if (!process.env.SENDER_API_KEY || !process.env.SENDER_GROUP_ID) return [];
  return sender.findBlocked();
}

// Compatibilidade com rotas antigas (pages/api/newsletter/*, exclude-subscriber).
export function getEmailProvider() { return emailProvider; }
export const emailProvider = {
  removeContact: (email) => removeContact(email),
  sendTest: ({ toEmail, subject, htmlContent, textContent }) =>
    sendTransactionalEmail({ toEmail, subject: `[TESTE] ${subject}`, htmlContent, textContent }),
};
export const sendTransactional = (args) => sendTransactionalEmail(args);
