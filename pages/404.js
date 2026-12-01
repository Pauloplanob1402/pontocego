import Link from "next/link";
import SiteLayout from "../components/SiteLayout";

export default function NotFound() {
  return (
    <SiteLayout title="Página não encontrada" path="/404" noindex>
      <div className="wrap"><div className="pagehead">
        <span className="kicker">404</span><h1 tabIndex={-1}>Esta página virou ponto cego</h1>
        <p className="muted">Não encontramos o que você procurava.</p>
        <p style={{ marginTop: 18 }}><Link className="btn" href="/">Voltar à edição de hoje</Link></p>
      </div></div>
    </SiteLayout>
  );
}
