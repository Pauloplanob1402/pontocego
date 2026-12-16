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
EMPRESAS.push(
  {
    id: "tramontina",
    empresa: "Tramontina",
    cidade: "Carlos Barbosa",
    titulo: "Tramontina, de Carlos Barbosa: a ferraria que o mundo inteiro usa na cozinha",
    selo: "História pública, com fonte",
    compartilhar: "Quem olha vê panela e faca. O ponto cego é não ver a ferraria — e a mulher que segurou a empresa quando o fundador morreu.",
    paragrafos: [
      "Em 1911, Valentin Tramontina abriu uma pequena ferraria em Carlos Barbosa, no Rio Grande do Sul. Em 1925, começou a fazer canivetes com cabo de osso, de forma artesanal.",
      "Quando Valentin morreu, em 1939, quem assumiu foi a esposa, Elisa de Cecco Tramontina.",
      "A partir de 1949, com Ivo Tramontina e Ruy J. Scomazzon, a empresa entrou em nova fase de crescimento, saiu da cutelaria para ferramentas, cozinha e materiais elétricos, fez a primeira exportação em 1966, para o Chile, e hoje está presente em mais de 120 países, segundo a própria Tramontina.",
      "Quem olha de fora vê panela e faca. O ponto cego é não ver a ferraria — e a mulher que segurou a empresa quando o fundador morreu.",
      "Na tua casa, qual objeto da Tramontina está lá há mais tempo — e quem comprou ele?",
    ],
    fonte: { nome: "Tramontina, nossa história", url: "https://global.tramontina.com/nossa-historia" },
  },
  {
    id: "farmacias-sao-joao",
    empresa: "Farmácias São João",
    cidade: "Passo Fundo",
    titulo: "Farmácias São João, de Passo Fundo: o menino que lia bula de remédio",
    selo: "História pública, com fonte",
    compartilhar: "Quem olha vê preço baixo. O ponto cego é não ver que a rede nasceu de um menino lendo bula para cuidar direito de quem chegava no balcão.",
    paragrafos: [
      "Pedro Henrique Kappaun Brair começou a trabalhar aos 9 anos, em Santo Augusto, e aos 14 foi atendente na farmácia dos tios, em Iraí, onde lia as bulas dos remédios no tempo vago para atender melhor.",
      "Em 1979, depois de anos economizando, comprou a primeira farmácia, em Campo Novo. Em 1996, abriu a primeira filial, em Nova Prata, e a rede ganhou o nome Farmácias São João — homenagem ao padroeiro local, ao de Santo Augusto e ao pai dele, João.",
      "Em 2000 chegou a Passo Fundo, mercado competitivo, apostando no público feminino e em preço baixo. Em 2025, segundo a própria rede, abriu a loja 1200.",
      "Quem olha de fora vê preço baixo. O ponto cego é não ver que a rede nasceu de um menino lendo bula para cuidar direito de quem chegava no balcão.",
      "Quem é a pessoa da farmácia do teu bairro que conhece tua família pelo nome?",
    ],
    fonte: { nome: "Farmácias São João, quem somos", url: "https://www.saojoaofarmacias.com.br/quem-somos" },
  }
);
EMPRESAS.push(
  {
    id: "sicredi",
    empresa: "Sicredi",
    cidade: "Nova Petrópolis",
    titulo: "Sicredi, de Nova Petrópolis: o padre que ensinou o colono a ser dono do próprio banco",
    selo: "História pública, com fonte",
    compartilhar: "Quem olha vê um banco. O ponto cego é não ver que o cliente, ali, também é dono.",
    paragrafos: [
      "Em 1902, em Nova Petrópolis, o padre suíço Theodor Amstad e 19 pequenos produtores criaram a Caixa Rural de Nova Petrópolis, a primeira cooperativa de crédito da América Latina, segundo o próprio Sicredi.",
      "A ideia era simples e estranha para a época: quem usa o dinheiro também pode ser dono dele. Viajando pelo interior do Rio Grande do Sul, Amstad ajudou a formar novas cooperativas.",
      "Em 1995 nasceu o Banco Cooperativo Sicredi, o primeiro banco cooperativo privado do Brasil, ainda segundo a instituição. Hoje aquela caixa rural é a Sicredi Pioneira RS.",
      "Quem olha de fora vê um banco. O ponto cego é não ver que o cliente, ali, também é dono — e que isso nasceu numa colônia de pequenos produtores em 1902.",
      "Você já foi dono de alguma coisa junto com outras pessoas? Como foi decidir junto?",
    ],
    fonte: { nome: "Sicredi, trajetória do Sicredi", url: "https://www.sicredi.com.br/site/blog/institucional/trajetoria-do-sicredi/" },
  },
  {
    id: "marcopolo",
    empresa: "Marcopolo",
    cidade: "Caxias do Sul",
    titulo: "Marcopolo, de Caxias do Sul: a oficina de carrocerias de ônibus que se transformou em multinacional com presença global, em mais de 140 países",
    selo: "História pública, com fonte",
    compartilhar: "Quem olha vê ônibus. O ponto cego é não ver que o valor estava na experiência do passageiro.",
    paragrafos: [
      "Em 6 de agosto de 1949, em Caxias do Sul, os irmãos Nicola, Paulo Bellini e outros sócios abriram a Nicola & Cia, uma pequena oficina, com quinze funcionários, para fabricar carrocerias para ônibus, que inicialmente eram de madeira e totalmente artesanais.",
      "Em 1953, a empresa passou a fazer estruturas de aço para carrocerias. Em 1968, lançou um modelo de ônibus chamado Marcopolo, em homenagem ao viajante Marco Polo — e em razão do grande sucesso alcançado, em 1971 a empresa adotou esse nome.",
      "Hoje a sede continua em Caxias do Sul e a Marcopolo é fabricante de carrocerias de ônibus conhecida no Brasil e fora dele.",
      "Quem olha de fora vê ônibus. O ponto cego é não ver que o valor não estava no motor e nem na mecânica, e sim na experiência do passageiro que viaja e na capacidade de fabricar com alta capacidade, flexibilidade e nível de customização o veículo ideal para cada aplicação em qualquer mercado em todo o mundo — e que tudo começou com carrocerias de madeira, feitas de forma artesanal.",
      "Qual foi a viagem de ônibus que você nunca esqueceu — e o que fez ela ficar na memória?",
    ],
    fonte: { nome: "Marcopolo, quem somos", url: "https://www.marcopolo.com.br/quem-somos/institucional" },
  }
);
EMPRESAS.push({
  id: "piccadilly",
  empresa: "Piccadilly",
  cidade: "Igrejinha",
  titulo: "Piccadilly, de Igrejinha: conforto e beleza podem andar juntos",
  selo: "História pública, com fonte",
  compartilhar: "Quem olha vê sapato bonito. O ponto cego é achar que conforto e beleza não cabem no mesmo pé.",
  paragrafos: [
    "A Piccadilly nasceu em Igrejinha, no Rio Grande do Sul, fundada em 1955 por Almiro Grings, segundo o blog oficial da empresa. O fundador dá nome ao Parque Almiro Grings, onde acontece a Oktoberfest da cidade.",
    "O ponto cego que a história sugere: durante muito tempo, sapato feminino foi tratado como escolha entre bonito e confortável, como se um anulasse o outro.",
    "A leitura do Ponto Cego é que a mulher real não vive essa escolha no papel. Ela trabalha, caminha, cuida da casa e da família, e precisa do pé inteiro no dia inteiro.",
    "Quem olha de fora vê sapato bonito. O ponto cego é achar que conforto e beleza não cabem no mesmo pé.",
    "Qual sapato confortável você usa há anos e não troca por nada?",
  ],
  fonte: { nome: "Blog Piccadilly, Igrejinha", url: "https://blog.piccadilly.com.br/venha-para-igrejinha-e-confira-a-32a-oktoberfest-com-a-piccadilly/" },
});

EMPRESAS.push({
  "id": "wellvin",
  "empresa": "Wellvin Alimentos",
  "cidade": "Sapiranga",
  "titulo": "Wellvin, de Sapiranga: a marca que valoriza tempero de verdade e para a gôndola",
  "selo": "História pública, com fonte",
  "compartilhar": "Quem olha vê tempero. O ponto cego é não ver que a confiança nasce antes do sabor, no detalhe que o gigante ignora.",
  "paragrafos": [
    "Você entra no mercado com pressa. A lista está na cabeça, o carrinho está pesado e a gôndola dos temperos é um paredão de potes iguais, todos gritando a mesma coisa. Aí, no meio daquela fileira sem rosto, uma embalagem te para. Bonita. Caprichada. Com vida. Você ainda não sentiu o cheiro, ainda não provou nada, mas já entendeu uma coisa: ali dentro, alguém teve cuidado.",
    "Agora me responde, com sinceridade: você compra tempero pelo sabor ou pela confiança que enxerga antes de abrir o pote?",
    "Todo mundo acha que sabe a resposta. É o sabor, claro. Só que a verdade que a gôndola conta é outra: antes do sabor, vem o olhar. Antes da primeira colherada, alguém precisou acreditar. E acreditar, numa prateleira onde gigantes disputam cada centímetro com preço, promoção e tamanho, é a coisa mais difícil que uma marca pode conquistar.",
    "É aqui que entra a Wellvin. A Wellvin Sabor e Saúde Alimentos nasceu em Sapiranga, no Rio Grande do Sul, e começou suas atividades em 28 de novembro de 2000, segundo o próprio site da empresa. Alimentos naturais, conservas e condimentos. Sabor aliado a saúde. Mais de duas décadas depois, ela continua de pé — e ninguém dura mais de vinte anos por acidente — todo mundo é grande para si, e a Wellvin é grande na vida de quem conhece a marca.",
    "Dura porque viu o que os grandes, ocupados demais sendo grandes, não enxergam: que o detalhe ignorado é onde a confiança nasce. Na página Quem somos, a Wellvin conta que a jornada começa na seleção criteriosa das matérias-primas e que atender vai além de fornecer produto: proximidade com o cliente, transparência e ética nos relacionamentos, para construir laços duradouros.",
    "A embalagem bonita que dá vida ao tempero na gôndola do mercado e do atacado é só a parte visível desse cuidado — a primeira conversa, antes do sabor, dizendo sem palavras: a gente se importou. O gigante pode baixar o preço e ocupar a ponta da gôndola. O que ele não pode fazer é estar perto, caprichar em cada pote como quem sabe que cada pote carrega a própria reputação.",
    "Quem olha de fora vê tempero na gôndola. O ponto cego é não ver que a confiança nasce antes do sabor, no detalhe que o gigante ignora — e que é assim, com cuidado e proximidade, que a Wellvin, de Sapiranga, dura mais de vinte anos presente no dia a dia de quem compra, cozinha e volta para buscar o mesmo pote.",
    "Na nossa prateleira já está a Marcopolo, gigante de Caxias do Sul, multinacional presente em mais de 140 países. Agora entra a Wellvin, do lado dela, com o mesmo respeito. A Wellvin é de perto para nós porque a gente conhece a marca, ela está presente nas nossas vidas no dia a dia, na gôndola do mercado e na mesa de casa — também somos de Sapiranga. Porque história boa não se mede pelo tamanho da fábrica. Mede-se pelo tamanho do cuidado.",
    "E você, da próxima vez que parar diante da gôndola: vai escolher pelo preço, ou pela embalagem que te fez acreditar antes de abrir?"
  ],
  "fonte": {
    "nome": "Wellvin Alimentos, site oficial",
    "url": "https://wellvin.com.br/"
  }
});

EMPRESAS.push({
  id: "fruki",
  empresa: "Fruki Bebidas",
  cidade: "Lajeado",
  titulo: "Fruki, de Lajeado: o nome que guarda o fundador dentro da garrafa",
  selo: "História pública, com fonte",
  compartilhar: "Encontrei uma marca que guarda o fundador no nome: Fruki, fruta + Kirst, desde 1924 no Rio Grande do Sul.",
  paragrafos: [
    "Em 1924, em Arroio do Meio, Emílio Kirst fundou a Kirst & Companhia, fábrica de refrigerantes e cervejas feita para sustentar a família — e foi a família que a atravessou por um século.",
    "Em 1971, a empresa se mudou para a vizinha Lajeado e lançou o Guaraná Fruki. O nome junta \"Fru\", de frutas, com \"ki\", de Kirst, sobrenome do fundador. Hoje a Fruki segue de administração familiar, com sede em Lajeado e fábrica também em Paverama.",
    "O ponto cego que a Fruki enxergou: refrigerante não é só bebida, é presença. Ela ficou perto — nome que o gaúcho reconhece na prateleira e na mesa do almoço de domingo. Todo mundo é grande para si; a Fruki é grande na vida de quem cresceu com ela na geladeira de casa.",
    "Você já sabia que o nome Fruki guarda o fundador dentro dele?",
  ],
  fonte: { nome: "Governo do Rio Grande do Sul, histórico da Fruki", url: "https://estado.rs.gov.br/empresa-de-refrigerante-apresenta-planos-de-expansao-a-secretaria-geral-de-governo" },
});

EMPRESAS.push({
  id: "dado-bier",
  empresa: "Dado Bier",
  cidade: "Porto Alegre",
  titulo: "Dado Bier, de Porto Alegre: a cerveja que ensinou o Brasil a degustar",
  selo: "História pública, com fonte",
  compartilhar: "Encontrei a marca que ensinou o Brasil a degustar cerveja, não só a gelar: Dado Bier, Porto Alegre, desde 1995.",
  paragrafos: [
    "Em 1995, na Avenida Nilo Peçanha, em Porto Alegre, Eduardo Bier inaugurou a primeira cervejaria artesanal do Brasil. O sobrenome dele já dizia tudo: Bier significa cerveja em alemão. Mas o que ele enxergou foi outra coisa.",
    "O Brasil da época só sabia elogiar a temperatura da cerveja: \"gelada\" era o maior elogio que uma cerveja recebia. A Dado Bier inverteu a cena — colocou a fábrica dentro do bar e o cliente degustando diferentes estilos no lugar onde a cerveja nascia. Não era mais só matar a sede; era provar, comparar, escolher.",
    "Três décadas depois, a marca segue gaúcha e pioneira. Todo mundo é grande para si; a Dado Bier é grande porque mudou a pergunta que o brasileiro faz diante de um copo: não é mais \"tá gelada?\", é \"qual estilo é esse?\".",
    "Você lembra da primeira vez que provou um estilo diferente de cerveja?",
  ],
  fonte: { nome: "Dado Bier, site oficial", url: "https://dadobier.com.br/" },
});

EMPRESAS.push({
  id: "herval",
  empresa: "Grupo Herval",
  cidade: "Dois Irmãos",
  titulo: "Grupo Herval, de Dois Irmãos: a madeireira que enxergou a casa inteira",
  selo: "História pública, com fonte",
  compartilhar: "Começou serrando madeira em 1959. Um ano depois já fazia caixa para calçado e vendia material de construção, móvel e eletrodoméstico. Quem enxerga a casa inteira não fica preso na tábua.",
  paragrafos: [
    "Em 1º de outubro de 1959, liderada por Felippe Seger Sobrinho e familiares, nasceu a Madeireira Herval, no então distrito de Santa Maria do Herval. Quem olha de fora vê madeira serrada. O ponto cego estava logo ali, no ano seguinte.",
    "Em 1960, a empresa já não vendia só madeira: passou a fabricar caixas de madeira para calçados — no coração do Vale calçadista — e abriu uma loja de construção, ferragem, móveis e eletrodomésticos. Ou seja, desde o início ela enxergou o que muita empresa demora décadas para ver: a madeira não era o fim. O fim era a vida que se constrói com ela — o sapato que sai da fábrica, a casa que se levanta, o móvel que entra pela porta.",
    "Depois veio a sequência de quem seguiu esse olhar: móveis estofados em 1970, a unidade de Móveis e Colchões em 1973 e, em 1980, a fábrica de espumas — quando surge o Grupo Herval, com as divisões Comércio, Móveis e Química. Em 1986, a fábrica se transferiu para o complexo industrial na BR-116, em Dois Irmãos, onde permanece até hoje.",
    "Hoje o Grupo reúne marcas de indústria, varejo e serviços e atende mercados em mais de 20 países, segundo o próprio site. Todo mundo é grande para si; o Grupo Herval é grande na vida de quem dorme, senta e constrói com o que nasceu de uma madeireira de família.",
    "Você já tinha reparado que marcas como Herval, taQi e iPlace nasceram da mesma madeireira de Dois Irmãos? Responde nos comentários:",
  ],
  fonte: { nome: "Grupo Herval, Nossa História", url: "https://herval.com.br/nossa-historia/" },
});

EMPRESAS.push({
  id: "altero",
  empresa: "Altero",
  cidade: "Sapiranga",
  titulo: "Altero, de Sapiranga: a peça que decide o valor da bolsa, do sapato e da casa",
  selo: "História pública, com fonte",
  compartilhar: "Encontrei uma marca de Sapiranga que valoriza a peça que ninguém repara: a fivela, o ilhós, o puxador. Desde 1979, a Altero faz o detalhe decidir o valor da bolsa, do sapato e da casa.",
  paragrafos: [
    "Em 1979, em Sapiranga, nasceu uma metalúrgica. Quem olha de fora vê metal. O ponto cego é não ver onde esse metal vai parar: na fivela da bolsa, no ilhós do calçado, no puxador do móvel, na maçaneta da porta. A peça que quase ninguém repara é justamente a que a mão toca primeiro — e a que, sem a gente perceber, decide se aquilo parece comum ou parece valioso.",
    "Segundo o site oficial, a Altero construiu sua história no setor metalúrgico fabricando metais para diferentes aplicações, consolidou o nome no mercado de moda — bolsas, calçados e acessórios para grandes marcas nacionais e globais — e levou a mesma expertise de design para a linha de metais para casa, móveis e decoração: puxadores, maçanetas e acessórios que valorizam os ambientes. A empresa se apresenta como referência para marcas e talentos na América Latina, com design exclusivo, inovação e qualidade em metais para moda e decoração de interiores.",
    "Na linha do tempo que a própria Altero publicou nos 46 anos, a história começa com Alcimar Lodetti fundando a Metalúrgica Lodetti em Sapiranga, em 1979; no ano seguinte, ele já viajava à Itália em busca de parceiros e tecnologia. Em 1991, abriu a primeira loja da linha Moda em Novo Hamburgo; em 1999, lançou a linha Casa. Ou seja: de Sapiranga, enxergou cedo que metal não é só matéria-prima. É design, é brilho, é o detalhe que faz o produto do outro brilhar.",
    "Todo mundo é grande para si; a Altero é grande na vida de quem cria — o estilista, o arquiteto, o marceneiro — e de quem, sem saber o nome da peça, sente a diferença na mão todos os dias. Também somos de Sapiranga: a Altero é de perto para nós, presente no dia a dia da cidade e do Vale do Sinos, e presente no Brasil e no mundo nas grandes marcas nacionais e globais que usam suas peças, segundo o site oficial.",
    "Você já tinha reparado que a peça menor da bolsa, do sapato ou do móvel pode ser a que mais valoriza o conjunto? Responde nos comentários:",
  ],
  fonte: { nome: "Altero Casa, Quem Somos", url: "https://alterocasa.com.br/en/quem-somos" },
});

EMPRESAS.push({
  id: "argenta",
  empresa: "Argenta",
  cidade: "Flores da Cunha",
  titulo: "Argenta, de Flores da Cunha: o posto que abriu no fim de semana e enxergou o banheiro",
  selo: "História pública, com fonte",
  compartilhar: "Começou numa sala de 12 metros quadrados em Flores da Cunha. Entrou no posto porque ninguém abria no fim de semana. E transformou banheiro limpo em bandeira. Quem enxerga o detalhe que o cliente sente não fica preso no preço do litro.",
  paragrafos: [
    "Em 1985, depois da morte do pai, os irmãos Neco e Deunir Argenta fundaram a Ditrento Comércio e Representações, em Flores da Cunha. Começaram numa sala alugada de 12 metros quadrados, com uma máquina de escrever e um telefone alugado, revendendo e distribuindo produtos para a indústria vinícola da Serra Gaúcha.",
    "Para aproveitar as viagens, passaram a buscar açúcar em São Paulo e fornecer aos clientes. Foi aí que apareceu o ponto cego que ninguém no setor estava olhando: os postos não abriam aos fins de semana, e o abastecimento travava as entregas. Em vez de reclamar da estrada, os irmãos propuseram ampliar o funcionamento de um posto em Flores da Cunha, com atendimento aos sábados, domingos e feriados. Em 1993, entraram no mercado de combustíveis.",
    "Depois veio o segundo olhar, o que virou bandeira. Numa palestra na CIC Caxias em dezembro de 2026, Neco Argenta defendeu que inovação não é só tecnologia: pode nascer de uma necessidade elementar do cliente. O exemplo que ele citou foi o projeto Banheiro Limpo, implantado na rede de postos. Reportagem do Valor Econômico já registrava, em 2022, que o jeito SIM de atendimento e o banheiro impecável nos postos e lojas também são bandeiras do grupo.",
    "Ou seja: enquanto muita gente enxerga posto como litro e preço, a Argenta enxergou a parada inteira — a família que precisa de um banheiro limpo na estrada, o motorista que quer ser bem atendido no domingo, a confiança de voltar. Todo mundo é grande para si; a Argenta é grande na vida de quem pega a estrada e encontra cuidado onde esperava só combustível. Segundo dados apresentados pelo próprio empresário na CIC Caxias, hoje são mais de 220 postos próprios e mil postos bandeirados, num ecossistema que reúne marcas como SIM Rede, Charrua, Nexta/Petronas e Vinícola Luiz Argenta.",
    "Você já escolheu voltar a um posto não pelo preço, mas pelo cuidado — banheiro limpo, atendimento, loja organizada? Responde nos comentários:",
  ],
  fonte: { nome: "CIC Caxias do Sul, palestra de Neco Argenta", url: "https://ciccaxias.org.br/noticias/2026/12/07/neco-argenta-fala-sobre-a-construcao-de-legado-empresarial/" },
});

EMPRESAS.push({
  id: "di-paolo",
  empresa: "Di Paolo",
  cidade: "Garibaldi",
  titulo: "Di Paolo, de Garibaldi: cada prato é uma arte, e a arte é a mesa da Nonna",
  selo: "História pública, com fonte",
  compartilhar: "Começou em 1994 em Garibaldi, com o nome do avô que veio da Itália em 1890. Não inventou um prato: enxergou que a mesa farta da Nonna, servida em sequência e com padrão, era a obra inteira. Cada prato é uma arte porque a arte é a memória.",
  paragrafos: [
    "Em 1994, em Garibaldi, na Serra Gaúcha, Paulo Geremia inaugurou o Giuseppe Posto Per Mangiare. O nome era homenagem ao avô, Giuseppe Geremia, patriarca da família de imigrantes italianos que saiu da Província de Vicenza, no Vêneto, e chegou ao Brasil em 1890. Paulo é o 12º filho de uma família de 15 irmãos — em casa, como ele já contou, abria-se um restaurante todos os dias. Antes de ser dono, aprendeu o ofício servindo: no serviço militar fez curso de garçom e depois trabalhou em restaurantes da Serra, aprendendo o preparo do galeto.",
    "O ponto cego que ele enxergou não foi inventar um prato novo. Foi perceber que a comida da imigração italiana — aquela da mesa farta da família — podia ser servida como experiência completa, em sequência, com o mesmo padrão do primeiro ao último cliente. O centro é o galeto al primo canto: ave jovem, de aproximadamente 500 gramas, finamente temperada, assada em brasa, crocante por fora e suculenta por dentro. Ao redor, a sequência que virou assinatura: sopa de capeletti com pão colonial, saladas de radicci com bacon, polenta frita e brustolada, queijo à dorê, massas e molhos. Cada prato chega como parte de uma obra só — a arte aqui não é enfeite no prato, é a mesa inteira contando de onde aquela família veio.",
    "À receita original do galeto, criada pela família Peccini na década de 1950 em Caxias do Sul, o Di Paolo incorporou novos temperos e criou uma receita singular, eleita por mais de 10 anos consecutivos pelo Guia Quatro Rodas o melhor galeto do Brasil, segundo o site oficial. A marca mudou de nome com o tempo — Giuseppe Posto Per Mangiare virou Casa Di Paolo em 2008 e Di Paolo Galeto em 2019, aos 25 anos — mas a essência declarada continua a mesma: ser simples e eficaz, saber fazer e querer fazer, saber servir e saber ensinar.",
    "Da primeira casa em Garibaldi, a rede se espalhou pelo Brasil levando a culinária típica da Serra Gaúcha — inclusive ao Recanto Maestro, em Restinga Sêca, onde a unidade abriu em 2015 na entrada daquele centro de arte, cultura e hospitalidade. Todo mundo é grande para si; o Di Paolo é grande na vida de quem senta à mesa e reconhece, num galeto assado na brasa, a história da própria família.",
    "Qual prato da sua família merecia ser servido como obra de arte, em sequência, para o Brasil inteiro conhecer? Responde nos comentários:",
  ],
  fonte: { nome: "Di Paolo, Nossa História", url: "https://dipaolo.com.br/di-paolo/" },
});

EMPRESAS.push({
  id: "amplo-imoveis",
  empresa: "Amplo Imóveis",
  cidade: "Sapiranga",
  titulo: "Amplo Imóveis, de Sapiranga: o relacionamento continua depois da assinatura",
  selo: "História pública, com fonte",
  compartilhar: "Assinou, pegou a chave e a equipe continuou do lado, com a mesma atenção. Na Amplo, o relacionamento continua depois da assinatura — e a humanidade no atendimento é o diferencial que o cliente percebe.",
  paragrafos: [
    "Assinou. Pegou a chave. E aí bate o silêncio.",
    "É o momento que quase ninguém conta. A família comemorou, a foto da chave saiu, e no dia seguinte chegam as perguntas que não estavam no contrato: a papelada, a conta, o vizinho, a rua nova, a vida inteira cabendo numa casa que ainda não parece casa. Junto com a alegria, vem o medo. E a dúvida que ninguém confessa em voz alta: será que eu fiz a escolha certa?",
    "O livro Nunca mais perca um cliente, de Joey Coleman, chama isso pelo nome: é a fase da insegurança depois da decisão. O ponto central da obra é que a empresa não perde o cliente na hora de conquistar. Perde depois, quando some. A maioria investe tudo para convencer, comemora a assinatura como se fosse a linha de chegada e abandona o cliente justamente nos primeiros dias, quando ele está mais inseguro. Quem fica do lado nessa hora não ganha um contrato. Ganha um cliente para a vida inteira — e alguém que indica o nome sem ninguém pedir.",
    "Esse é o ponto cego do mercado imobiliário: achar que o trabalho termina na assinatura. Para o cliente, o relacionamento precisa continuar depois dela, com a mesma atenção. Casa não é um produto qualquer. É o endereço dos próximos anos, o lugar onde a família vai viver, onde os filhos vão crescer. Quem entrega a chave e desaparece não perdeu um cliente. Perdeu a confiança de uma família inteira.",
    "A Amplo Imóveis, na Avenida Vinte de Setembro, em Sapiranga, fez o caminho contrário — como equipe. Na experiência de quem já foi cliente de lá, depois da chave o relacionamento continua com a mesma atenção de sempre: Gabriel Veeck e Lidiane são os rostos conhecidos, e toda a equipe da Amplo sustenta esse cuidado no dia a dia, atendendo, respondendo e resolvendo. Não é só atendimento. É humanidade percebida em cada contato — estar ali na fase do medo, responder a dúvida pequena como se fosse grande, tratar a família depois da chave com o mesmo cuidado, o mesmo respeito e a mesma atenção de antes dela.",
    "É por isso que o nome da Amplo é lembrado. Não pelo anúncio, não pela placa na frente do imóvel. Pelo que acontece depois, e por quem faz acontecer: uma equipe inteira. Quando alguém pergunta onde procurar casa em Sapiranga, a resposta de quem foi bem cuidado é o nome de uma equipe: fala com o pessoal da Amplo, fala com o Gabriel Veeck, com a Lidiane e com todo mundo que cuida de você depois da chave.",
    "Porque cliente não se perde no preço. Se perde no abandono depois que o contrato foi assinado. E uma equipe que entende isso, como a equipe da Amplo entendeu, não precisa correr atrás de cliente novo todo mês: o cliente antigo traz o próximo, com o nome na boca e a confiança no peito.",
    "Depois que você pegou a chave da sua casa, a imobiliária continuou do seu lado ou sumiu no dia seguinte à assinatura? Responde nos comentários:",
  ],
  fonte: { nome: "Amplo Imóveis, site oficial", url: "https://www.amploimoveis.com.br/" },
});

EMPRESAS.push({
  id: "clip-sapiranga",
  empresa: "Clip Sapiranga",
  cidade: "Sapiranga",
  titulo: "Clip, de Sapiranga: a loja linda que a gente volta encantado",
  selo: "História pública, com fonte",
  compartilhar: "Somos clientes da Clip de Sapiranga. Fomos esta semana e saímos encantados, como sempre: loja linda e atendimento de toda a equipe.",
  paragrafos: [
    "Somos clientes da Clip de Sapiranga. Ainda esta semana fomos à loja, na Rua Sete de Setembro, e saímos encantados. Como sempre.",
    "Não é só produto bonito bem exposto. É loja linda, organizada, que dá vontade de desacelerar: livraria, papelaria, utilidades, brinquedos, presente. Cada setor parece pensado para a vida real da família.",
    "O ponto cego que a Clip enxergou: papelaria não é só papel. É onde a vida se organiza — escola da criança, escritório, casa que recebe a família. A Rede Clip nasceu em 2016, da união de 26 empresários gaúchos. Dez anos depois, a loja conta a própria história assim: era uma vez uma papelaria.",
    "Mas beleza, sozinha, não faz cliente voltar. O que faz voltar é gente. O diferencial percebido é o atendimento de toda a equipe: atenção, paciência, humanidade. Não é um rosto só. É a equipe inteira no mesmo padrão.",
    "Por isso a indicação vem pronta em Sapiranga: vai na Clip, lá te atendem bem.",
    "Qual setor da Clip você entra primeiro? Responde nos comentários:",
  ],
  fonte: { nome: "Rede Clip, fundação em 2016", url: "https://pt.wikipedia.org/wiki/Rede_Clip" },
});
EMPRESAS.push({
  id: "higra",
  empresa: "Higra",
  cidade: "São Leopoldo",
  titulo: "Higra, de São Leopoldo: boa intenção sem estrutura não escala",
  selo: "História pública, com fonte",
  compartilhar: "Boa intenção sem estrutura não escala. A Higra transformou o sonho do fundador em instituto para crianças e jovens.",
  paragrafos: [
    "Muita empresa faz ação social.",
    "Pouca pergunta por que tanta ação boa para no meio do caminho.",
    "A Higra, de São Leopoldo, enxergou esse ponto cego.",
    "O problema, nas palavras do Instituto Silvino Geremia, não é falta de iniciativa.",
    "É falta de continuidade.",
    "Silvino Geremia fundou a Higra em 2000.",
    "Ele morreu em fevereiro de 2024.",
    "O sonho dele era dar a crianças e jovens em situação de vulnerabilidade uma chance de crescer em ambiente saudável.",
    "O filho, Alexsandro Geremia, CEO da Higra, e Alethea Geremia transformaram esse sonho em estrutura.",
    "Criaram o Instituto Silvino Geremia.",
    "Não é ação isolada.",
    "É plataforma para projeto nascer, crescer e se sustentar.",
    "Com governança.",
    "Com medição de resultado.",
    "Com transparência.",
    "Um projeto já mostra o caminho.",
    "É o Índias Capilé, com o Clube Aimoré.",
    "São mais de 50 meninas da base, sub-15 e sub-17.",
    "Futebol, sim.",
    "Mas também acompanhamento psicológico e nutricional.",
    "Vínculo com a família.",
    "Perspectiva de futuro.",
    "Toda empresa tem um ponto cego.",
    "A Higra viu o dela: ajudar uma vez é gesto.",
    "Ajudar com estrutura é legado.",
    "Manda para quem está começando do zero e acha que boa intenção basta.",
  ],
  fonte: { nome: "Higra e Instituto Silvino Geremia, sites oficiais", url: "https://institutosilvinogeremia.com.br/" },
});
