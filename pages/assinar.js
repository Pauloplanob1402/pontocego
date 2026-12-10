import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { secoes } from "../lib/site";

export default function Assinar() {
  return (
    <SiteLayout title="Assinar" description="Assine o Ponto Cego grátis: 2 vezes por semana, uma história de 6 minutos sobre a psicologia por trás da notícia." current="assinar" path="/assinar">
      <div className="wrap">
        <div className="pagehead">
          <h1 tabIndex={-1}>Assine o Ponto Cego grátis</h1>
          <p className="muted">Duas vezes por semana, uma história de 6 minutos sobre a psicologia por trás da notícia. Sem spam, sem custo, cancele quando quiser.</p>
        </div>
        <div className="apoio-form"><SubscribeBox variant="hero" /></div>
        <p className="muted" style={{ textAlign: "center" }}>Você confirma em 1 clique no e-mail que enviamos. Se não chegar em alguns minutos, confira a caixa de spam.</p>
        <section className="home-sec" aria-label="O que chega na sua caixa de entrada">
          <span className="kicker">O que você recebe</span>
          <ol className="passos">
            {secoes.map((s) => <li key={s.nome}><b>{s.nome}</b><span>{s.texto}</span></li>)}
          </ol>
        </section>
      </div>
    </SiteLayout>
  );
}
