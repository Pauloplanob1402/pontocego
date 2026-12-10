// Configuração fixa do site (textos que quase nunca mudam). Edite aqui.
export const site = {
  "nome": "Ponto Cego",
  "tagline": "O detalhe psicológico por trás do que move o mundo.",
  "taglineAlt": "O que está acontecendo enquanto todo mundo olha para o mesmo lugar.",
  "dominio": "ptcego.com.br",
  "url": "https://www.ptcego.com.br",
  "emailContato": "oi@ptcego.com.br",
  "emailEdicao": "edicao@ptcego.com.br",
  "emailResposta": "oi@ptcego.com.br",
  "subscribeEndpoint": "/api/subscribe",
  "duploOptin": false,
  "heroTitulo": "Todos veem a notícia. Poucos veem o ponto cego.",
  "heroSub": "Duas vezes por semana, uma história curta sobre a psicologia por trás do que aconteceu: o viés, o medo ou o desejo que ninguém contou. Direto no seu e-mail, de graça.",
  "heroMeta": "Grátis, sem spam. Você confirma em 1 clique no e-mail que enviamos. Cancele quando quiser.",
  "promessa": [
    "2 vezes por semana, direto no seu e-mail.",
    "Leitura de 6 minutos.",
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
  },
  {
    "id": "negocios",
    "nome": "Negócios"
  }
];

// As cinco seções de toda edição (páginas Assinar e Sobre)
export const secoes = [
  {
    "nome": "O Espelho",
    "texto": "A pergunta que abre a edição."
  },
  {
    "nome": "O Ponto Cego",
    "texto": "A história e o detalhe que ninguém contou."
  },
  {
    "nome": "O Desfecho",
    "texto": "O número ou a cena que fecha a ideia."
  },
  {
    "nome": "O Radar",
    "texto": "As notícias que importam, sem ruído."
  },
  {
    "nome": "A Pausa",
    "texto": "Um livro e uma pergunta para levar com você."
  }
];

/** Endereço de onde o e-mail realmente sai (o que o leitor deve salvar nos contatos). Só no servidor; cai no padrão do site. */
export function remetenteEmail() {
  return (process.env.EMAIL_PUBLIC_SENDER || process.env.SENDER_FROM_EMAIL || site.emailEdicao || site.emailContato).trim();
}

/** Aviso curto de entrega, igual em todo o site. Sem endereço fixo: vale para qualquer remetente (Sender ou Brevo). */
export const AVISO_CAIXA = "Não achou na caixa de entrada? Olhe o Spam: se estiver lá, clique em “Não é spam” e salve o remetente nos contatos.";
