import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { site as S, secoes } from "../lib/site";

export default function Assinar() {
  return (
    <SiteLayout title="Assinar" description="Receba o Ponto Cego no seu e-mail, sem hora marcada: cinco seções, 5 a 6 minutos de leitura, grátis por enquanto." current="assinar" path="/assinar">
      <div className="wrap">
        <div className="pagehead">
          <h1 tabIndex={-1}>Um ponto cego a menos, quando você menos esperar</h1>
          <p className="muted">{S.taglineAlt}</p>
        </div>
        <div className="apoio-form"><SubscribeBox variant="hero" /></div>
        <section className="home-sec" aria-label="O que chega na sua caixa de entrada">
          <span className="kicker">Em cada edição</span>
          <ol className="passos">
            {secoes.map((s) => <li key={s.nome}><b>{s.nome}</b><span>{s.texto}</span></li>)}
          </ol>
        </section>
      </div>
    </SiteLayout>
  );
}
