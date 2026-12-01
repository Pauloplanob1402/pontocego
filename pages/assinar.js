import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { site as S, secoes } from "../lib/site";

export default function Assinar() {
  return (
    <SiteLayout title="Assinar" description="Receba o Ponto Cego todas as manhãs: uma edição por dia, cinco seções, cinco minutos de leitura." current="assinar" path="/assinar">
      <div className="wrap">
        <div className="pagehead"><span className="kicker">Assinar</span><h1 tabIndex={-1}>Um ponto cego a menos, todos os dias</h1><p className="muted">{S.taglineAlt}</p></div>
        <div style={{ maxWidth: "44rem", margin: "0 auto" }}><SubscribeBox variant="final" /></div>
        <div className="about" style={{ marginTop: 44 }}>
          <h2 style={{ border: 0, margin: 0, padding: 0 }}>O que chega na sua caixa de entrada</h2>
          <ul className="send">{secoes.map((s) => <li key={s.nome}><b>{s.nome}</b><br />{s.texto}</li>)}</ul>
          <p><Link href="/">Ver a edição mais recente</Link></p>
        </div>
      </div>
    </SiteLayout>
  );
}
