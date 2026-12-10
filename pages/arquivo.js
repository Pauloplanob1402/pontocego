import SiteLayout from "../components/SiteLayout";
import { Chips, EditionList, EmptyState } from "../components/ArchiveParts";
import SubscribeBox from "../components/SubscribeBox";
import { getPublished, toCard, cacheHeaders } from "../lib/editions";

export async function getServerSideProps({ res }) {
  cacheHeaders(res);
  return { props: { cards: (await getPublished()).map(toCard) } };
}

export default function Arquivo({ cards }) {
  return (
    <SiteLayout title="Arquivo" description="Arquivo do Ponto Cego: todas as edições da newsletter gratuita sobre a psicologia por trás da notícia, uma ideia em cada edição." current="arquivo" path="/arquivo">
      <div className="wrap">
        <header className="pagehead">
          <span className="kicker">Arquivo</span>
          <h1 tabIndex={-1}>Edições anteriores</h1>
          <p className="muted">Uma ideia em cada edição, em uma frase.{cards.length > 0 ? ` ${cards.length} ${cards.length === 1 ? "edição publicada" : "edições publicadas"}, da mais recente para a primeira.` : ""}</p>
        </header>
        <div className="arq">
          <Chips />
          <EditionList
            cards={cards}
            vazio={<EmptyState titulo="A primeira edição está chegando." texto="Assine e receba assim que for ao ar." href="/assinar" link="Assinar grátis" />}
          />
        </div>
        <SubscribeBox variant="final" />
      </div>
    </SiteLayout>
  );
}
