import Link from "next/link";
import SiteLayout from "../components/SiteLayout";

export default function Erro500() {
  return (
    <SiteLayout title="Algo deu errado" path="/500" noindex>
      <div className="wrap">
        <div className="pagehead">
          <h1 tabIndex={-1}>Algo deu errado do nosso lado</h1>
          <p className="muted">Já estamos de olho. Tente de novo em alguns instantes.</p>
          <p className="acao"><Link className="btn" href="/">Voltar ao início</Link></p>
        </div>
      </div>
    </SiteLayout>
  );
}
