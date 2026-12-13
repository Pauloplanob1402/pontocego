// Seção "Empresa que viu o ponto cego".
// Cada história: fato confirmado em fonte pública linkada, selo de origem,
// foto só com autorização. Nova história entra aqui, uma por vez, após aprovação.
export const EMPRESAS = [
  {
    id: "reserva-mini",
    empresa: "Reserva / Reserva Mini",
    cidade: "Rio de Janeiro",
    titulo: "Reserva Mini, do Rio de Janeiro: o erro que virou marca",
    selo: "História pública, com fonte",
    compartilhar: "O erro que virou marca: mil polos infantis, uma semana, uma empresa nova.",
    paragrafos: [
      "Uma colaboradora da Reserva errou o pedido. Encomendou mil camisas polo infantis. Era para serem cem.",
      "Na maioria das empresas, a cena seguinte é conhecida: bronca, prejuízo e alguém pagando pelo erro. Na Reserva, a liderança fez o contrário. Entregou o problema para a própria responsável resolver.",
      "Ela distribuiu as peças pelas lojas, como oferta especial de Dia dos Pais. O estoque acabou em uma semana.",
      "O ponto cego estava ali: a empresa achava que vendia roupa para homem adulto. O erro mostrou que havia um pai comprando para o filho, esperando uma marca que falasse com os dois.",
      "Daquele pedido errado nasceu a Reserva Mini, a marca infantil da companhia. E a colaboradora que errou virou, tempo depois, a CEO dessa vertical.",
      "Erro todo mundo comete. O que muda a história é o que a empresa enxerga dentro dele.",
    ],
    fonte: {
      nome: "Portal Publicitário, relato de Rony Meisler no Fórum E-Commerce Brasil 2026",
      url: "https://portalpublicitario.com.br/rony-meisler-marca-reserva-forum-ecbr-2026/",
    },
  },
];

// Prateleira pública: histórias com fonte, sem foto sem permissão e sem fingir autorização.
// Convite e aprovação vêm antes de qualquer história contada pela própria empresa.
EMPRESAS.push(
  {
    id: "havaianas",
    empresa: "Havaianas / Alpargatas",
    cidade: "São Paulo e Campina Grande",
    titulo: "Havaianas: a sandália barata que virou moda",
    selo: "História pública, com fonte",
    compartilhar: "A sandália que era só preço virou moda sem deixar de ser sandália.",
    paragrafos: [
      "Por décadas, a Havaianas foi tratada como produto popular, vendido pelo preço. Quem comprava, comprava porque era barata.",
      "O ponto cego estava no olhar: a empresa via uma sandália de baixa renda. O cliente, com o tempo, podia ver outra coisa no pé: cor, estilo e identidade.",
      "Em 1994, a Havaianas Top, de uma cor só, reposicionou a sandália como moda, sem abandonar o modelo tradicional que todo mundo já conhecia.",
      "A virada não foi trocar o produto. Foi enxergar que o mesmo objeto podia significar outra coisa para quem usava.",
    ],
    fonte: { nome: "Strong, poder do CMO: reposicionamento da Havaianas", url: "https://strong.com.br/blog/poder-do-cmo-havaianas-reposicionamento/" },
  },
  {
    id: "cacau-show",
    empresa: "Cacau Show",
    cidade: "São Paulo e Itapevi",
    titulo: "Cacau Show: os ovos que não existiam",
    selo: "História pública, com fonte",
    compartilhar: "Ele vendeu 2.000 ovos de Páscoa que o fornecedor não fabricava. E entregou.",
    paragrafos: [
      "Aos 17 anos, Alexandre Costa vendeu 2.000 ovos de Páscoa de 50 gramas. Depois descobriu o problema: o fornecedor não fabricava naquele tamanho.",
      "O ponto cego era simples e brutal: ele tinha vendido uma promessa que ainda não existia. Cancelar era o caminho fácil.",
      "Em vez de cancelar, ele produziu os ovos à mão em três dias, com ajuda de uma senhora que fazia chocolate caseiro, e entregou no prazo.",
      "Daí nasceu a Cacau Show. A empresa começou quando o erro virou responsabilidade, não desculpa.",
    ],
    fonte: { nome: "G4 Business, biografia de Alexandre Costa", url: "https://g4business.com/biografias/ale-costa" },
  },
  {
    id: "o-boticario",
    empresa: "O Boticário",
    cidade: "Curitiba",
    titulo: "O Boticário: a sala de espera que virou loja",
    selo: "História pública, com fonte",
    compartilhar: "A farmácia vendia fórmula. A espera do cliente virou a oportunidade.",
    paragrafos: [
      "Em 1977, O Boticário era uma farmácia de manipulação em Curitiba. O negócio parecia ser a fórmula que o cliente pedia.",
      "O ponto cego estava na espera. Enquanto a fórmula ficava pronta, o cliente ficava ali, olhando, conversando e esperando ser atendido.",
      "A sala de espera agradável e o atendimento ao balcão abriram caminho para cosméticos próprios. Em 1979, veio a loja no aeroporto.",
      "A virada foi perceber que experiência também vende, mesmo quando o produto ainda nem está pronto.",
    ],
    fonte: { nome: "O Boticário, nossa história", url: "https://www.boticario.com.br/nossa-historia" },
  },
  {
    id: "natura-refil",
    empresa: "Natura",
    cidade: "São Paulo e Cajamar",
    titulo: "Natura: a embalagem que voltou",
    selo: "História pública, com fonte",
    compartilhar: "Em 1983, a Natura viu a embalagem descartada como problema de quem vendia.",
    paragrafos: [
      "A indústria de cosméticos tratava a embalagem descartada como problema de quem comprava. Vendeu, acabou, jogou fora.",
      "O ponto cego estava depois da venda. A empresa enxergava o produto cheio, mas não o frasco vazio na casa do cliente.",
      "Em 1983, a Natura foi a primeira empresa brasileira de cosméticos a oferecer refil, enxergando a embalagem como parte do problema.",
      "A virada foi mudar a pergunta: não é só o que a gente vende. É também o que sobra depois.",
    ],
    fonte: { nome: "Natura, nossa história", url: "https://ri.natura.com.br/a-companhia/nossa-historia/" },
  }
);
EMPRESAS.push({
  id: "italiany",
  empresa: "Massas Italiany",
  cidade: "Sapiranga",
  titulo: "Italiany, de Sapiranga: a garagem da Dona Sueli que virou fábrica",
  selo: "História pública, com fonte",
  compartilhar: "Começou na garagem da mãe, em Sapiranga. Hoje a Italiany leva massa fresca para o Brasil inteiro.",
  paragrafos: [
    "Tudo começou na garagem da casa de Dona Sueli Almeida Naissinger, em Sapiranga. Ela comprava as massas prontas e, com os filhos Paulo, Alessandro e Cleia, preparava os recheios, embalava, congelava e vendia pizzas.",
    "Quando a pizza congelada popularizou a R$ 1,99, a família teve que vender tudo e começar do zero. Era o ponto cego: eles achavam que vendiam pizza, mas o valor estava na massa feita pela família.",
    "Com receitas da Nonna, Dona Sueli passou a produzir massas frescas. Em 1996, alugaram um pavilhão para expandir. Depois ela precisou tratar um câncer, e Paulo e Alessandro assumiram a gestão.",
    "Em 2007, às vésperas do falecimento de Dona Sueli, os filhos realizaram um sonho da mãe: compraram o primeiro prédio próprio da empresa. Em 2020, inauguraram uma nova fábrica em Sapiranga.",
    "Hoje, segundo a própria empresa, a Italiany tem mais de cinco mil clientes ativos, frota própria com mais de 50 veículos e mais de 250 empregos diretos. Quem fez, ainda faz. E a foto da mãe continua sendo a protagonista da história.",
  ],
  fonte: { nome: "Italiany, a nossa história", url: "https://www.italiany.com.br/italiany" },
});
