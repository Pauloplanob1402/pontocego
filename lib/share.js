// Mensagens prontas de WhatsApp. Um só lugar para e-mail e site: texto montado aqui, codificado com encodeURIComponent.
// Os links levam utm_source=whatsapp para o admin/analytics distinguirem quem veio de compartilhamento.
// IMPORTANTE: o link compartilhado nunca leva nome nem token do leitor.
const NOME = "Ponto Cego";

export const shareUrl = (permalink) => `${permalink}${permalink.includes("?") ? "&" : "?"}utm_source=whatsapp&utm_medium=compartilhar`;

/** https://wa.me/?text=... (sem número: o WhatsApp abre a lista de contatos para o leitor escolher). */
export const waUrl = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Mensagem para mandar a pergunta da edição a um amigo (Contágio: moeda social + conversa).
 * Sem pergunta, mantém a mensagem antiga para quem já chama assim (ex.: e-mail). */
export function editionShareText({ title, pontoCego, pergunta, permalink, min }) {
  const q = String(pergunta || "").trim();
  if (q) {
    return ["Eu li esta pergunta no Ponto Cego e lembrei de você:", "", q, "", `Qual é a sua resposta? ${shareUrl(permalink)}`].join("\n");
  }
  const linhas = ["Li isso no Ponto Cego e lembrei de você:", "", `*${String(title || "").trim()}*`];
  if (pontoCego) linhas.push(String(pontoCego).trim());
  linhas.push("", `Leva ${min || 5} min, vale o café: ${shareUrl(permalink)}`);
  return linhas.join("\n");
}

/** Mensagem para mandar só a frase (ideia que fica / frase em destaque). */
export function quoteShareText({ text, permalink }) {
  return `“${String(text || "").trim()}”\n\n— ${NOME}\n${shareUrl(permalink)}`;
}
