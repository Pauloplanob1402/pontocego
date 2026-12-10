import SiteLayout from "../../components/SiteLayout";
import EditionView from "../../components/EditionView";
import { getEditionPage, cacheHeaders } from "../../lib/editions";
import { teaserOf, unmark } from "../../lib/newsletter/teaser";
import { muroAtivo } from "../../lib/leitor";
import { categoriaPrincipal } from "../../lib/editions";
import { temas } from "../../lib/site";

export async function getServerSideProps({ params, res }) {
  cacheHeaders(res); // igual para todo mundo (só o começo), por isso pode ficar na CDN
  const page = await getEditionPage(params.numero);
  if (!page) return { notFound: true };
  // Muro de cadastro: o texto restante NUNCA entra nas props (nem no HTML, nem no /_next/data). Assinante busca em /api/leitura.
  const gated = muroAtivo();
  const edition = gated ? teaserOf(page.edition) : unmark(page.edition);
  // anterior = mais antiga, próxima = mais nova. Só título e data vão para o navegador (página mais leve).
  const pick = (x) => (x ? { id: x.id, date: x.date, title: x.title || x.angulo.titulo } : null);
  return { props: { edition, gated, isLatest: page.isLatest, prev: pick(page.prev), next: pick(page.next) } };
}

export default function EdicaoPage({ edition, gated, prev, next }) {
  return (
    <SiteLayout
      title={edition.angulo.titulo}
      description={edition.pontoCego}
      current="arquivo"
      editionNumber={edition.id}
      path={`/edicoes/${edition.id}`}
      article={{ title: edition.angulo.titulo, date: edition.date, gated, section: categoriaPrincipal(edition).nome || (temas.find((t) => t.id === categoriaPrincipal(edition).id) || {}).nome }}
    >
      <div className="wrap">
        <EditionView e={edition} prev={prev} next={next} />
      </div>
    </SiteLayout>
  );
}
