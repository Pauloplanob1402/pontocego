// Peças de entregabilidade em um só lugar: Reply-To e cabeçalhos de descadastro (RFC 8058, exigência do Gmail).
import { site } from "../site";

const base = () => (process.env.APP_URL || site.url).replace(/\/$/, "");

/** Quem recebe as respostas. Responder o e-mail é o sinal mais forte de reputação no Gmail, então precisa ser um endereço real do domínio. */
export const replyToAddress = () => process.env.EMAIL_REPLY_TO || site.emailResposta;

/** URL curta de descadastro no próprio domínio. `kind`: "t" = leitor da lista (token), "r" = convidado por indicação (id da indicação). */
export const unsubscribeUrl = (kind, value) => `${base()}/descadastrar?${kind}=${encodeURIComponent(value)}`;

/** Cabeçalhos de descadastro com um clique. O POST automático do Gmail cai em /descadastrar (ver pages/api/unsubscribe.js). */
// Só a URL https (sem mailto): um pedido por e-mail cairia na caixa oi@ sem ninguém processar.
export function unsubscribeHeaders(url) {
  return {
    "List-Unsubscribe": `<${url}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
