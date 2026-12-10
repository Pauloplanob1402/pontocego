import Link from "next/link";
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
    <SiteLayout title="Sobre" description="Quem escreve o Ponto Cego: a equipe da newsletter gratuita, 2 vezes por semana, sobre a psicologia por trás da notícia." current="sobre" path="/sobre">
      <div className="wrap">
        <div className="pagehead esq">
          <h1 tabIndex={-1}>Quem escreve o Ponto Cego</h1>
          <p className="muted">Somos a Equipe Ponto Cego: jornalistas e curiosos por comportamento humano que acreditam que a notícia conta só metade da história.</p>
        </div>
        <div className="about texto">
          <p>A outra metade está no ponto cego: o viés que distorce a decisão, o medo que trava a conversa, o desejo que move a multidão sem ninguém perceber.</p>
          <p>Duas vezes por semana, escolhemos uma história — da política à cultura, da tecnologia à vida comum — e mostramos o detalhe psicológico que explica o que aconteceu. Leitura de 6 minutos, direto no seu e-mail, de graça.</p>
          <p>Se algo aqui te fizer pensar diferente, responde o e-mail. A gente lê tudo.</p>
          <p>— Equipe Ponto Cego<br /><a href={`mailto:${S.emailContato}`}>{S.emailContato}</a></p>
          <h2>Por que o nome</h2>
          <p>O ponto cego é a região que o olho não enxerga e que o cérebro preenche sem avisar. Nas notícias é igual: sempre há algo parado no canto da cena enquanto todo mundo olha para o mesmo lugar.</p>
          <h2>Como escrevemos</h2>
          <ul className="send">{PRINCIPIOS.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}</ul>
          <h2>Compromisso com a verdade</h2>
          <p>Citamos as fontes, separamos fato de interpretação e corrigimos erros de forma visível. Os detalhes estão nos nossos <Link href="/padroes-editoriais">padrões editoriais</Link> — inclusive como usamos inteligência artificial e como pedir uma correção.</p>
          <h2>Correções</h2>
          <p>Errou, a gente corrige de forma visível, na própria edição, com nota e data — nunca em silêncio. Viu um erro? Escreva para <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>. O registro fica em <Link href="/correcoes">Correções</Link> e a política completa nos <Link href="/padroes-editoriais">padrões editoriais</Link>.</p>
          <h2>Contato</h2>
          <p>Sugestões, dúvidas e correções: <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>. Lemos tudo e respondemos.</p>
        </div>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
