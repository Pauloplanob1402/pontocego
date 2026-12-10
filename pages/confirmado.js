import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import { avisoCaixa, remetenteEmail } from "../lib/site";

export async function getServerSideProps({ query }) {
  return { props: { erro: !!query.erro, remetente: remetenteEmail() } };
}

export default function Confirmado({ erro, remetente }) {
  return (
    <SiteLayout title={erro ? "Link inválido" : "Inscrição confirmada"} path="/confirmado" noindex>
      <div className="wrap">
        <div className="pagehead">
          <h1 tabIndex={-1}>{erro ? "Este link não funcionou" : "Você está na lista"}</h1>
          <p className="muted">{erro ? "O link pode ter expirado ou já foi usado. Assine de novo para receber outro e-mail de confirmação." : `Você recebe o Ponto Cego 2 vezes por semana. ${avisoCaixa(remetente)}`}</p>
          <p className="acao"><Link className="btn" href={erro ? "/assinar" : "/"}>{erro ? "Assinar de novo" : "Ler a edição de hoje"}</Link></p>
        </div>
      </div>
    </SiteLayout>
  );
}
