// Configuração fixa do site (textos que quase nunca mudam). Edite aqui.
export const site = {
  "nome": "Ponto Cego",
  "tagline": "O detalhe psicológico por trás do que move o mundo, todo dia.",
  "taglineAlt": "O que está acontecendo enquanto todo mundo olha para o mesmo lugar.",
  "dominio": "ptcego.com.br",
  "url": "https://www.ptcego.com.br",
  "emailContato": "oi@ptcego.com.br",
  "emailEdicao": "edicao@ptcego.com.br",
  "emailResposta": "oi@ptcego.com.br",
  "subscribeEndpoint": "/api/subscribe",
  "duploOptin": false,
  "promessa": [
    "Uma edição por dia, sem hora marcada: pode chegar a qualquer momento.",
    "Cinco seções, 5 a 6 minutos de leitura.",
    "Sem spam. Cancele quando quiser."
  ]
};

export const temas = [
  {
    "id": "politica",
    "nome": "Política"
  },
  {
    "id": "tecnologia",
    "nome": "Tecnologia"
  },
  {
    "id": "comportamento",
    "nome": "Comportamento"
  },
  {
    "id": "cultura",
    "nome": "Cultura"
  },
  {
    "id": "mundo",
    "nome": "Mundo"
  }
];

// As cinco seções de toda edição (páginas Assinar e Sobre)
export const secoes = [
  {
    "nome": "Espelho do Dia",
    "texto": "Um gancho curto e psicológico para abrir a leitura."
  },
  {
    "nome": "O Ângulo Morto",
    "texto": "A história principal: fato, psicologia e narrativa, com uma ideia-chave para levar."
  },
  {
    "nome": "No Radar",
    "texto": "Notas curtas de política, tecnologia e mundo, cada uma com uma leitura afiada do ponto cego."
  },
  {
    "nome": "Fora de Série",
    "texto": "Um dado, estudo ou curiosidade inesperada que rende conversa."
  },
  {
    "nome": "A Pausa",
    "texto": "Fechamento humano, uma indicação cultural e uma pergunta para você responder."
  }
];

/** Endereço de onde o e-mail realmente sai (o que o leitor deve salvar nos contatos). Só no servidor; cai no padrão do site. */
export function remetenteEmail() {
  return (process.env.EMAIL_PUBLIC_SENDER || process.env.SENDER_FROM_EMAIL || site.emailEdicao || site.emailContato).trim();
}

/** Aviso curto de entrega, igual em todo o site. Sem endereço fixo: vale para qualquer remetente (Sender ou Brevo). */
export const AVISO_CAIXA = "Não achou na caixa de entrada? Olhe o Spam: se estiver lá, clique em “Não é spam” e salve o remetente nos contatos.";
