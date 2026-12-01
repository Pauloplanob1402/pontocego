/* PONTO CEGO — CONTEÚDO
   Tudo o que muda no dia a dia fica neste arquivo. Para publicar uma nova edição:
   copie o objeto da edição "001" no fim da lista, troque o id, a data e os textos. Nada mais precisa mudar.
   A edição mais recente (maior id com status "publicada") vira automaticamente a "Edição de Hoje". */
window.PONTO_CEGO = {
  site: {
    nome: "Ponto Cego",
    tagline: "O detalhe psicológico por trás do que move o mundo, todo dia.",
    taglineAlt: "O que está acontecendo enquanto todo mundo olha para o mesmo lugar.",
    dominio: "ptcego.com.br",
    url: "https://ptcego.com.br",
    emailContato: "oi@ptcego.com.br",             // contato geral e respostas dos leitores
    emailEdicao: "edicao@ptcego.com.br",          // remetente da newsletter diária (configurado no Brevo)
    emailResposta: "oi@ptcego.com.br",            // para onde vai o botão "Responder esta edição"
    subscribeEndpoint: "/api/subscribe",           // função na Vercel que cadastra o leitor no Brevo (ver README)
    duploOptin: false,                             // true se ativar confirmação por e-mail no Brevo (ver README)
    promessa: [
      "Uma edição por dia, na sua caixa de entrada, de manhã.",
      "Cinco seções, 5 a 6 minutos de leitura.",
      "Sem spam. Cancele quando quiser."
    ]
  },

  temas: [
    { id: "politica", nome: "Política" },
    { id: "tecnologia", nome: "Tecnologia" },
    { id: "comportamento", nome: "Comportamento" },
    { id: "cultura", nome: "Cultura" },
    { id: "mundo", nome: "Mundo" }
  ],

  /* As cinco seções de toda edição (usadas na página Assinar e Sobre) */
  secoes: [
    { nome: "Espelho do Dia", texto: "Um gancho curto e psicológico para abrir a manhã." },
    { nome: "O Ângulo Morto", texto: "A história principal: fato, psicologia e narrativa, com uma ideia-chave para levar." },
    { nome: "No Radar", texto: "Notas curtas de política, tecnologia e mundo, cada uma com uma leitura afiada do ponto cego." },
    { nome: "Fora de Série", texto: "Um dado, estudo ou curiosidade inesperada que rende conversa." },
    { nome: "A Pausa", texto: "Fechamento humano, uma indicação cultural e uma pergunta para você responder." }
  ],

  editions: [
    /* ---------- pautas de exemplo (aparecem como "Em breve" no Arquivo) ---------- */
    { id: "006", status: "pauta", date: "2026-12-03", readMin: 5, tags: ["mundo", "comportamento"], title: "Por que notícia ruim viaja mais rápido", pontoCego: "O cérebro dá mais atenção ao que ameaça, e é isso que enche o seu feed." },
    { id: "005", status: "pauta", date: "2026-12-02", readMin: 6, tags: ["comportamento"], title: "A reunião em que ninguém discorda", pontoCego: "Consenso rápido nem sempre é acordo. Muitas vezes é medo de ser o primeiro." },
    { id: "004", status: "pauta", date: "2026-12-01", readMin: 5, tags: ["cultura", "tecnologia"], title: "A série que você não consegue parar de assistir", pontoCego: "O fim do episódio foi desenhado para você não pensar em parar." },
    { id: "003", status: "pauta", date: "2026-11-30", readMin: 6, tags: ["politica"], title: "Por que a gente lembra do escândalo e esquece da lei", pontoCego: "História com vilão gruda. Texto de lei não tem rosto." },
    { id: "002", status: "pauta", date: "2026-11-29", readMin: 5, tags: ["tecnologia", "comportamento"], title: "O feed que sabe o que você vai querer", pontoCego: "Quando a sugestão chega antes do desejo, quem escolheu?" },

    /* ---------- EDIÇÃO PILOTO #001 ---------- */
    {
      id: "001", status: "publicada", date: "2026-11-28", readMin: 6, piloto: true,
      tags: ["comportamento", "politica", "tecnologia", "mundo", "cultura"],
      title: "O risco que virou paisagem",
      pontoCego: "Um risco que nunca deu problema não é menor. É um risco que parou de ser visto.",

      espelho: {
        texto: "Quando foi a última vez que você parou de enxergar um risco só porque ele nunca deu problema?",
        sub: "Em 1986, uma decisão de lançamento custou sete vidas. O mecanismo por trás dela está na sua reunião de segunda-feira."
      },

      angulo: {
        tag: "Comportamento",
        titulo: "O risco que virou paisagem",
        dek: "Na noite anterior ao lançamento do Challenger, os engenheiros tinham os dados. O que faltava não era informação.",
        autor: "Redação Ponto Cego",
        corpo: [
          { t: "p", x: "Na noite de 27 de janeiro de 1986, uma teleconferência reuniu engenheiros da Morton Thiokol, fabricante dos foguetes auxiliares do ônibus espacial, e gestores da NASA. A manhã seguinte seria a mais fria já registrada num lançamento: cerca de 2 °C, contra 12 °C do lançamento mais frio até então. Entre os engenheiros, Roger Boisjoly temia que a borracha dos anéis de vedação (os O-rings) endurecesse com o frio e deixasse escapar gás quente." },
          { t: "h", x: "A prova invertida" },
          { t: "p", x: "A conversa tomou um rumo curioso. Em vez de a Thiokol provar que era seguro lançar, os engenheiros foram pressionados a provar que era perigoso. Um gerente da NASA perguntou, irritado, se a empresa queria adiar o lançamento até abril. Robert Lund, vice-presidente de engenharia da Thiokol, ouviu de um superior que tirasse o chapéu de engenheiro e pusesse o de gerente. Mudou de voto. O lançamento foi autorizado." },
          { t: "p", x: "O Challenger se desintegrou 73 segundos depois da decolagem, na manhã de 28 de janeiro." },
          { t: "h", x: "Não faltou dado. Sobrou rotina." },
          { t: "p", x: "A socióloga Diane Vaughan passou anos estudando o caso e deu nome ao que viu: normalização do desvio. Em voos anteriores, os anéis já tinham apresentado desgaste. A cada missão que terminava bem, o sinal de alerta perdia força. Cada erosão sem catástrofe virava evidência de que o sistema aguentava." },
          { t: "quote", x: "O perigo raramente chega como surpresa. Chega como rotina que ninguém mais questiona." },
          { t: "p", x: "Esse é o ponto cego. Não é um buraco de informação. É uma informação que virou paisagem. A mente economiza energia: o que se repete sem consequência é rebaixado de alerta para pano de fundo." },
          { t: "h", x: "Troque a Flórida por uma planilha" },
          { t: "p", x: "Pense na meta que todo mundo sabe que não vai fechar. No servidor que cai só às vezes. No cliente que atrasa como sempre. A cada mês sem desastre, o risco parece menor e a pergunta que abriria a reunião fica mais cara de fazer." },
          { t: "p", x: "Duas práticas simples ajudam. Inverter o ônus da prova: em vez de pedir que alguém prove que é perigoso, perguntar quem consegue provar que é seguro. E nomear, de propósito, uma pessoa cuja tarefa é discordar." }
        ],
        ideiaChave: "Um risco que nunca deu problema não é um risco menor. É um risco que parou de ser visto.",
        paraLevar: "Teste da paisagem: liste três riscos que o seu time não discute há mais de seis meses. Para cada um, pergunte: o que mudou desde a última vez que olhamos de verdade?",
        fontes: [
          "Relatório da Comissão Rogers sobre o acidente do Challenger (1986).",
          "Diane Vaughan, The Challenger Launch Decision (University of Chicago Press, 1996).",
          "Depoimentos de Roger Boisjoly e Robert Lund à comissão presidencial (1986)."
        ]
      },

      radar: [
        { tag: "Política", titulo: "Depois da eleição, a torcida continua sem jogo",
          texto: "As urnas de 2026 já fecharam, mas o hábito de acompanhar política como quem acompanha um time segue ligado nas conversas de família e nos grupos de mensagem.",
          pontoCego: "Identidade de grupo pesa mais que argumento: defendemos o nosso lado mesmo quando não há mais nada em disputa. Perguntar “o que me faria mudar de ideia?” desarma o reflexo." },
        { tag: "Tecnologia", titulo: "O assistente que sempre concorda com você",
          texto: "Pesquisadores de inteligência artificial descrevem um comportamento chamado bajulação: sistemas conversacionais que tendem a validar o que o usuário já pensa.",
          pontoCego: "É viés de confirmação com voz educada. Concordância parece competência. Teste: peça a melhor objeção à sua ideia antes de decidir." },
        { tag: "Mundo", titulo: "A Black Friday acabou. O relógio regressivo, não.",
          texto: "Contagens regressivas e avisos de “restam 3 unidades” são usados no comércio online do mundo todo para acelerar a decisão de compra.",
          pontoCego: "Escassez troca a pergunta “eu preciso disso?” por “e se eu perder?”. Segundo Kahneman e Tversky, a perda pesa mais que um ganho do mesmo tamanho." }
      ],

      foraDeSerie: {
        numero: "≈ 50%",
        legenda: "não viram o gorila",
        titulo: "O gorila que metade das pessoas não viu",
        texto: "Num experimento clássico, voluntários assistiam a um vídeo e contavam quantos passes um time de camisas brancas fazia. No meio da cena, uma pessoa fantasiada de gorila atravessava a quadra, parava, batia no peito e saía. Cerca de metade dos participantes não notou. Quanto mais concentrados na tarefa, menos enxergavam o que estava na cara.",
        conversa: "Para a conversa de hoje: foco intenso não é só concentração. É também cegueira seletiva.",
        fonte: "Simons e Chabris, “Gorillas in our midst”, Perception, 1999."
      },

      pausa: {
        texto: "Terminamos o dia como começamos: com uma pergunta pequena. Pontos cegos não avisam. Mas dá para treinar o olhar para o que está parado no canto da cena.",
        indicacao: { tipo: "Para ler", titulo: "O Alienista", autor: "Machado de Assis, 1882",
          porque: "Um médico de Itaguaí decide quem é são e quem é louco, e o critério vai ficando cada vez mais estranho. Curto, ácido e atualíssimo." },
        pergunta: "O que, no seu trabalho ou na sua casa, virou paisagem em 2026? Responda esta edição. Amanhã contamos as respostas mais curiosas."
      }
    }
  ]
};
