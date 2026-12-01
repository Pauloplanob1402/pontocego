import Link from "next/link";
import SiteLayout from "../components/SiteLayout";

export default function NotFound() {
  return (
    <SiteLayout title="Página não encontrada" path="/404" noindex>
      <div className="wrap">
        <div className="pagehead">
          <h1 tabIndex={-1}>Esta página virou ponto cego</h1>
          <p className="muted">Não encontramos o que você procurava. A edição de hoje está a um toque.</p>
          <p className="acao"><Link className="btn" href="/">Ler a edição de hoje</Link></p>
        </div>
      </div>
    </SiteLayout>
  );
}
