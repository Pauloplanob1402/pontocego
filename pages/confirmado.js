import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import { site as S } from "../lib/site";

export async function getServerSideProps({ query }) {
  return { props: { erro: !!query.erro } };
}

export default function Confirmado({ erro }) {
  return (
    <SiteLayout title={erro ? "Link inválido" : "Inscrição confirmada"} path="/confirmado" noindex>
      <div className="wrap">
        <div className="pagehead">
          <span className="kicker">{erro ? "Ops" : "Tudo certo"}</span>
          <h1 tabIndex={-1}>{erro ? "Este link não funcionou" : "Inscrição confirmada"}</h1>
          <p className="muted">{erro ? "O link pode ter expirado ou já foi usado. Faça a inscrição de novo e peça outro e-mail de confirmação." : `A próxima edição chega de manhã. Adicione ${S.emailEdicao} aos seus contatos para ela não cair no spam.`}</p>
          <p style={{ marginTop: 18 }}><Link className="btn" href={erro ? "/assinar" : "/"}>{erro ? "Assinar de novo" : "Ler a edição de hoje"}</Link></p>
        </div>
      </div>
    </SiteLayout>
  );
}
