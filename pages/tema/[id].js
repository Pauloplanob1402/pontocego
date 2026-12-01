import SiteLayout from "../../components/SiteLayout";
import { EditionCard } from "../../components/EditionView";
import { Chips } from "../arquivo";
import { getPublished, toCard, cacheHeaders } from "../../lib/editions";
import { temas } from "../../lib/site";

export async function getServerSideProps({ params, res }) {
  const tema = temas.find((t) => t.id === params.id);
  if (!tema) return { notFound: true };
  cacheHeaders(res);
  const cards = (await getPublished()).filter((e) => (e.tags || []).includes(tema.id)).map(toCard);
  return { props: { tema, cards } };
}

export default function TemaPage({ tema, cards }) {
  return (
    <SiteLayout title={tema.nome} description={`Edições do Ponto Cego sobre ${tema.nome.toLowerCase()}.`} current="tema" path={`/tema/${tema.id}`}>
      <div className="wrap">
        <div className="pagehead"><span className="kicker">Tema</span><h1 tabIndex={-1}>{tema.nome}</h1><p className="muted">Tudo o que o Ponto Cego já olhou por este ângulo.</p></div>
        <Chips ativo={tema.id} />
        {cards.length ? <div className="cards">{cards.map((e) => <EditionCard key={e.id} e={e} />)}</div> : <p className="muted" style={{ textAlign: "center" }}>Ainda não há edições neste tema.</p>}
      </div>
    </SiteLayout>
  );
}
