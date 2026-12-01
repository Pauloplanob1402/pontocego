import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { site as S, secoes } from "../lib/site";

const PRINCIPIOS = [
  ["Simples", "Uma tese clara por história. Hierarquia limpa, leitura escaneável, sem poluição."],
  ["Inesperado", "Abrimos uma lacuna de curiosidade e a fechamos com um ângulo que a primeira leitura não mostra."],
  ["Concreto", "Cenas, objetos, números e exemplos vivos no lugar de abstrações vazias."],
  ["Credível", "Contexto, bastidores e fontes citadas, sem economês nem psicologês de enfeite."],
  ["Emocional e útil", "Admiração, surpresa ou empatia, sem cinismo, e uma ideia que você queira encaminhar."],
  ["História e ritual", "Notícia como história humana, no ritmo de uma pausa do dia, com convite à resposta."],
];

export default function Sobre() {
  return (
    <SiteLayout title="Sobre" description="O Ponto Cego é uma newsletter diária sobre política, tecnologia, comportamento, cultura e mundo, com um olhar psicológico." current="sobre" path="/sobre">
      <div className="wrap">
        <div className="pagehead"><span className="kicker">Sobre</span><h1 tabIndex={-1}>Sobre o Ponto Cego</h1></div>
        <div className="about">
          <p>O Ponto Cego é uma newsletter diária sobre política, tecnologia, comportamento, cultura e mundo, escrita com um olhar psicológico. Em cada edição procuramos o que as pessoas costumam ignorar na superfície das notícias: vieses, incentivos invisíveis, medos, o desejo de pertencer, mecanismos de poder e atritos humanos.</p>
          <h2>Por que o nome</h2>
          <p>O ponto cego é a região que o olho não enxerga e que o cérebro preenche sem avisar. Nas notícias é igual: existe sempre algo parado no canto da cena enquanto todo mundo olha para o mesmo lugar.</p>
          <h2>Como escrevemos</h2>
          <ol>{PRINCIPIOS.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}</ol>
          <h2>O que chega todo dia</h2>
          <ul className="send">{secoes.map((s) => <li key={s.nome}><b>{s.nome}</b><br />{s.texto}</li>)}</ul>
          <h2>De onde vem a inspiração</h2>
          <p>Nos inspiramos em autores que sabem transformar ideias em histórias que ficam, como Malcolm Gladwell e Stephen Covey, e em outros que escrevem com a mesma clareza e curiosidade. Mas a inspiração maior vem de quem nos lê: leitores que acompanham o nosso trabalho, respondem às edições e mandam as perguntas que ainda não tínhamos feito.</p>
          <h2>Compromisso com a verdade</h2>
          <p>Citamos as fontes, separamos fato de interpretação e corrigimos erros de forma visível.</p>
          <h2>Contato</h2>
          <p>Sugestões, dúvidas e correções: <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>. A edição diária sai de {S.emailEdicao}. Ponto Cego em <b>{S.dominio}</b>.</p>
        </div>
        <SubscribeBox variant="final" />
      </div>
    </SiteLayout>
  );
}
