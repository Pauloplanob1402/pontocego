import SiteLayout from "../components/SiteLayout";
import { site as S } from "../lib/site";

const contato = (assunto, corpo) =>
  `mailto:${S.emailContato}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;

const portas = [
  {
    id: "marca",
    rotulo: "Marca / empresa",
    titulo: "Sua empresa viu um ponto cego?",
    texto: [
      "Conte para a gente. Se for verdade, com fonte ou autorização, pode virar história.",
      "A versão contada pela empresa, com frase própria, foto, marcação ou destaque, só sai depois que a empresa aprovar a prévia.",
    ],
    acao: "Contar a história da empresa",
    href: contato(
      "Trabalhe com a gente — marca",
      "Empresa:\nCidade:\nQuem aprova a prévia:\nO que a empresa não estava enxergando:\nA cena em que percebeu:\nO que mudou:\nFato público que pode ser conferido:\nAutoriza foto e marcação? sim/não/quero conversar\n"
    ),
  },
  {
    id: "comercio-local",
    rotulo: "Comércio local",
    titulo: "Seu cliente precisa enxergar melhor?",
    texto: [
      "Farmácia, ótica, mercado, padaria, clínica, loja e serviço de perto vivem de confiança.",
      "A conversa começa por utilidade para o leitor e pela história real do negócio. Sem barulho e sem promessa milagrosa.",
    ],
    acao: "Conversar sobre comércio local",
    href: contato(
      "Trabalhe com a gente — comércio local",
      "Comércio:\nCidade:\nQuem é o dono ou a dona:\nQuem vocês atendem:\nUma utilidade real para o leitor:\nUma história que só vocês podem contar:\n"
    ),
  },
  {
    id: "colaborador",
    rotulo: "Colaborador / colaboradora",
    titulo: "Uma tarefa pequena por semana.",
    texto: [
      "Conferir fonte, sugerir pauta, revisar legenda, indicar história local ou apontar erro antes de publicar.",
      "Não é vaga aberta e não é promessa de contratação. É uma porta para conversa futura, com crédito quando publicar.",
    ],
    acao: "Mostrar o que você faz bem",
    href: contato(
      "Trabalhe com a gente — colaborador",
      "Nome:\nCidade:\nO que você faz bem:\nUm trabalho público seu:\nUma pauta com fonte que você traria:\nTopa começar por um teste pequeno, combinado antes? sim/não\n"
    ),
  },
  {
    id: "anunciante",
    rotulo: "Anunciante futuro",
    titulo: "Apoio aparece como apoio.",
    texto: [
      "Estamos construindo audiência e hábito. Não vendemos número que não temos, não inventamos alcance e não prometemos viralização.",
      "Quando houver apoio, ele fica separado da notícia, identificado como apoio. Marca não compra pauta, capa, opinião nem resposta.",
    ],
    acao: "Conversar sobre apoio futuro",
    href: contato(
      "Trabalhe com a gente — anunciante futuro",
      "Empresa:\nCidade:\nQuem decide:\nQue utilidade vocês querem apoiar:\nO que vocês não querem prometer ao leitor:\n"
    ),
  },
];

export default function TrabalheComAGente() {
  return (
    <SiteLayout
      title="Trabalhe com a gente"
      description="Marca, comércio local, colaborador e anunciante futuro: quatro portas para construir com o Ponto Cego, sem número inventado e sem promessa falsa."
      current="trabalhe-com-a-gente"
      path="/trabalhe-com-a-gente"
    >
      <div className="wrap">
        <div className="pagehead esq">
          <h1 tabIndex={-1}>Trabalhe com a gente.</h1>
          <p className="muted">Não somos grandes ainda. Somos úteis, conferidos e constantes.</p>
          <p className="muted">Quem entrar agora ajuda a construir o tamanho sem quebrar a confiança.</p>
        </div>

        <div className="about texto">
          <h2>A promessa honesta</h2>
          <p>Estamos construindo audiência e hábito.</p>
          <p>Não vendemos número que não temos. Não inventamos depoimento, resultado ou alcance.</p>
          <p>O que já existe é processo: fonte conferida, texto editado, um pedido só por peça e correção visível quando erramos.</p>
          <p>Tudo aberto e gratuito nesta fase.</p>
        </div>

        <div className="trabalhe-grid" aria-label="Quatro portas para trabalhar com o Ponto Cego">
          {portas.map((p) => (
            <article key={p.id} id={p.id} className="trabalhe-card">
              <p className="trabalhe-rotulo">{p.rotulo}</p>
              <h2>{p.titulo}</h2>
              {p.texto.map((t) => <p key={t}>{t}</p>)}
              <p><a className="trabalhe-acao" href={p.href}>{p.acao} →</a></p>
            </article>
          ))}
        </div>

        <div className="about texto">
          <h2>A casa é nossa. A vitrine é emprestada.</h2>
          <p>Domínio, site, arquivo, lista de e-mails e relação com o leitor são do Ponto Cego.</p>
          <p>Instagram e Facebook são vitrine, não casa. Post bom puxa para o site e para o cadastro, depois da leitura.</p>
          <p>Colaborador recebe crédito e aprendizado. Se um dia houver receita ligada ao trabalho dele, a conversa justa é combinada antes.</p>
          <p>Marca apoia utilidade e contexto. Não leva a pauta, a capa nem a audiência embora.</p>

          <h2>Como começar</h2>
          <p>Escolha uma porta acima e mande um e-mail curto para <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>.</p>
          <p>Respondemos um por vez. Sem disparo em massa. Sem spam.</p>
          <p>Se não for o momento, dizemos. Se for, combinamos o próximo passo pequeno.</p>
          <p>Para comércio que atende quem tem 50+, a outra casa é o <a href="https://vozdamanha.com.br/trabalhe-com-a-gente.html">Voz da Manhã</a>: letra grande, botão Ouvir e notícia sem gritaria.</p>
        </div>
      </div>
    </SiteLayout>
  );
}
