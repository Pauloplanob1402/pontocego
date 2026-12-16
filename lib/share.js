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

/** Contágio, parte 2: gatilho de uma linha no fim da edição, ligado a uma cena que se repete no dia a dia.
 * A cena sai do título/pergunta da própria edição; sem cena conhecida, fica a cena genérica, sem inventar fato. */
export function triggerLine({ title, pontoCego, pergunta } = {}) {
  const texto = `${title || ""} ${pergunta || ""} ${pontoCego || ""}`
    .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const cenas = [
    [/preco|terminado em 9|termina em 9|desconto/, "Da próxima vez que um preço terminar em 9, lembra desta pergunta."],
    [/\bpix\b/, "Da próxima vez que pagar no Pix sem sentir, lembra desta edição."],
    [/fila|espera/, "Da próxima vez que entrar numa fila, lembra desta pergunta."],
    [/elevador/, "Da próxima vez que entrar num elevador, lembra desta pergunta."],
    [/manchete|noticia|algoritmo|celular|instagram|rede social/, "Da próxima vez que abrir o celular e ver uma manchete, lembra desta pergunta."],
    [/torcida|futebol|jogo/, "Da próxima vez que torcer por um time, lembra desta pergunta."],
    [/mercado|supermercado|compra|gondola/, "Da próxima vez que estiver no mercado, lembra desta pergunta."],
    [/trabalho|reuniao|chefe|empresa/, "Da próxima vez que essa cena aparecer no trabalho, lembra desta pergunta."],
  ];
  const achou = cenas.find(([re]) => re.test(texto));
  return achou ? achou[1] : "Da próxima vez que essa cena aparecer no seu dia, lembra desta pergunta.";
}
