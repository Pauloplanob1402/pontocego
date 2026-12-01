import SiteLayout from '../components/SiteLayout';
import SubscribeForm from '../components/SubscribeForm';
import { BRAND } from '../lib/brand';
import { SECOES } from './index';

export default function Sobre() {
  return (
    <SiteLayout title={`Sobre — ${BRAND.nome}`} active="sobre" path="/sobre" description="O que é o Ponto Cego, como funciona cada edição e de onde vem a inspiração.">
      <div className="pagehead">
        <span className="kicker">Sobre</span>
        <h1>O que é o Ponto Cego</h1>
        <p className="muted">Uma newsletter diária sobre o que a maioria não está vendo.</p>
      </div>
      <div className="about">
        <p>Todo mundo tem um ponto cego: a região que o olho não alcança, mas que existe. Nas notícias, nas decisões e nos hábitos, acontece o mesmo. O Ponto Cego é uma edição por dia que escolhe um assunto relevante e mostra o detalhe psicológico que costuma ficar fora do enquadramento.</p>
        <h2>Como é cada edição</h2>
        <ol>
          {SECOES.map((s) => (
            <li key={s.nome}><b>{s.nome}.</b> {s.texto}</li>
          ))}
        </ol>
        <h2>De onde vem a inspiração</h2>
        <p>O Ponto Cego bebe na tradição de quem conta ideias como histórias, como Malcolm Gladwell, e de quem transforma comportamento em hábito e escolha, como Stephen Covey, além de outros autores que escrevem assim. E bebe, principalmente, dos nossos leitores: quem acompanha o trabalho, responde, discorda e manda perguntas que viram pauta.</p>
        <h2>Fale com a gente</h2>
        <p>Dúvidas, sugestões e respostas às edições: <a href={`mailto:${BRAND.emailContato}`}>{BRAND.emailContato}</a>.</p>
      </div>
      <SubscribeForm id="assine" final />
    </SiteLayout>
  );
}
