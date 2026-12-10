import SiteLayout from "../../components/SiteLayout";
import { Chips, EditionList, EmptyState } from "../../components/ArchiveParts";
import { getPublished, toCard, cacheHeaders, categoriaPrincipal } from "../../lib/editions";
import { temas } from "../../lib/site";

export async function getServerSideProps({ params, res }) {
  const tema = temas.find((t) => t.id === params.id);
  if (!tema) return { notFound: true };
  cacheHeaders(res);
  const cards = (await getPublished()).filter((e) => categoriaPrincipal(e).id === tema.id).map(toCard);
  return { props: { tema, cards } };
}

export default function TemaPage({ tema, cards }) {
  return (
    <SiteLayout title={tema.nome} description={`Edições do Ponto Cego sobre ${tema.nome.toLowerCase()}.`} current="tema" path={`/tema/${tema.id}`}>
      <div className="wrap">
        <header className="pagehead">
          <span className="kicker">Tema</span>
          <h1 tabIndex={-1}>{tema.nome}</h1>
          <p className="muted">Tudo o que o Ponto Cego já olhou por este ângulo.</p>
        </header>
        <div className="arq">
          <Chips ativo={tema.id} />
          <EditionList
            cards={cards}
            vazio={<EmptyState titulo={`Ainda não publicamos sobre ${tema.nome.toLowerCase()}.`} texto="Esta seção entra no menu quando a primeira edição do tema sair. Enquanto isso, veja o que já publicamos." href="/arquivo" link="Ver todas as edições" />}
          />
        </div>
      </div>
    </SiteLayout>
  );
}
