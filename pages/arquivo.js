import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import { EditionCard } from "../components/EditionView";
import { getPublished, toCard, cacheHeaders } from "../lib/editions";
import { temas } from "../lib/site";

export async function getServerSideProps({ res }) {
  cacheHeaders(res);
  return { props: { cards: (await getPublished()).map(toCard) } };
}

export function Chips({ ativo }) {
  return (
    <div className="chips" role="group" aria-label="Filtrar por tema">
      <Link className="chip" style={{ textDecoration: "none" }} href="/arquivo" aria-pressed={!ativo}>Todos</Link>
      {temas.map((t) => <Link key={t.id} className="chip" style={{ textDecoration: "none" }} href={`/tema/${t.id}`} aria-pressed={ativo === t.id}>{t.nome}</Link>)}
    </div>
  );
}

export default function Arquivo({ cards }) {
  return (
    <SiteLayout title="Arquivo" description="Todas as edições do Ponto Cego, uma ideia por dia." current="arquivo" path="/arquivo">
      <div className="wrap">
        <div className="pagehead"><span className="kicker">Arquivo</span><h1 tabIndex={-1}>Edições anteriores</h1><p className="muted">Uma ideia por dia. Para cada edição, o ponto cego em uma frase.</p></div>
        <Chips />
        {cards.length ? <div className="cards">{cards.map((e) => <EditionCard key={e.id} e={e} />)}</div> : <p className="muted" style={{ textAlign: "center" }}>Ainda não há edições publicadas.</p>}
      </div>
    </SiteLayout>
  );
}
