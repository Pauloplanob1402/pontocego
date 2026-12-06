import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { site as S } from "../lib/site";

const PRINCIPIOS = [
  ["Simples", "Uma tese clara por história, sem poluição."],
  ["Inesperado", "Um ângulo que a primeira leitura não mostra."],
  ["Concreto", "Cenas, números e exemplos no lugar de abstrações."],
  ["Credível", "Contexto e fontes citadas, sem economês."],
  ["Útil", "Uma ideia que você queira encaminhar."],
];

export default function Sobre() {
  return (
    <SiteLayout title="Sobre" description="O Ponto Cego é uma newsletter diária sobre política, tecnologia, comportamento, cultura e mundo, com um olhar psicológico." current="sobre" path="/sobre">
      <div className="wrap">
        <div className="pagehead esq">
          <h1 tabIndex={-1}>Sobre o Ponto Cego</h1>
          <p className="muted">Uma newsletter diária com um olhar psicológico sobre o que as notícias deixam de fora.</p>
        </div>
        <div className="about texto">
          <p>Em cada edição procuramos o que costuma passar despercebido: vieses, incentivos invisíveis, medos, o desejo de pertencer, mecanismos de poder. Política, tecnologia, comportamento, cultura e mundo.</p>
          <h2>Por que o nome</h2>
          <p>O ponto cego é a região que o olho não enxerga e que o cérebro preenche sem avisar. Nas notícias é igual: sempre há algo parado no canto da cena enquanto todo mundo olha para o mesmo lugar.</p>
          <h2>Como escrevemos</h2>
          <ul className="send">{PRINCIPIOS.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}</ul>
          <h2>Compromisso com a verdade</h2>
          <p>Citamos as fontes, separamos fato de interpretação e corrigimos erros de forma visível.</p>
          <h2>Contato</h2>
          <p>Sugestões, dúvidas e correções: <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>.</p>
        </div>
        <section className="home-sec estreita" aria-label="Assinar">
          <span className="kicker">Receba sem hora marcada</span>
          <div className="apoio-form esq"><SubscribeBox variant="hero" /></div>
        </section>
      </div>
    </SiteLayout>
  );
}
