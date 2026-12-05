// Indicação: um leitor informa nome + e-mail de alguém e essa pessoa recebe UM convite curto e pessoal
// (não a edição inteira) dizendo quem lembrou dela (ou "alguém que tem o seu contato", se o leitor preferiu o mistério).
//
// Base de persuasão: Cialdini (reciprocidade: o convite vem antes de qualquer pedido; afinidade e
// prova social: o convite vem de alguém que o amigo conhece) e Joe Girard (o leitor satisfeito é o
// melhor vendedor: o gesto leva 10 segundos e quem indica é agradecido quando o amigo entra).
//
// Entregabilidade: é e-mail frio para o Gmail. Por isso é curto, tem 1 botão para o próprio domínio (sem UTM),
// versão text/plain, Reply-To real e List-Unsubscribe + One-Click apontando para /descadastrar?r=<id>.
import { sendTransactionalEmail } from "../email/provider";
import { unsubscribeHeaders, unsubscribeUrl } from "../email/deliverability";
import { buildInviteEmail } from "./inviteEmail";
import { site } from "../site";

export const appUrl = () => (process.env.APP_URL || site.url).replace(/\/$/, "");

/** Última edição já enviada aos leitores: é a que o convite apresenta. */
export async function getLatestSentEdition(admin) {
  const { data } = await admin.from("editions").select("*").eq("status", "sent").order("sent_at", { ascending: false }).limit(1).maybeSingle();
  return data || null;
}

/** Monta assunto + HTML + texto + cabeçalhos do convite. `anonymous` = o indicador preferiu o mistério. */
export function buildReferralInvite({ edition, friendNome, referrerNome, anonymous, referralId }) {
  const optOutUrl = unsubscribeUrl("r", referralId);
  const mail = buildInviteEmail({
    edition, friendNome, referrerNome, anonymous,
    readUrl: `${appUrl()}/edicoes/${edition.number}`, // URL limpa, sem UTM e sem nome
    optOutUrl,
  });
  return { ...mail, headers: unsubscribeHeaders(optOutUrl) };
}

/** Envia o convite (e-mail avulso, nunca campanha). Lança erro se o provedor recusar. */
export async function sendReferralInvite({ edition, friendNome, friendEmail, referrerNome, anonymous, referralId }) {
  const mail = buildReferralInvite({ edition, friendNome, referrerNome, anonymous, referralId });
  return sendTransactionalEmail({ toEmail: friendEmail, toName: friendNome, ...mail });
}
