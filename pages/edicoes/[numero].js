import SiteLayout from "../../components/SiteLayout";
import EditionView from "../../components/EditionView";
import { getPublished, cacheHeaders } from "../../lib/editions";

export async function getServerSideProps({ params, res }) {
  cacheHeaders(res);
  const all = await getPublished();
  const edition = all.find((e) => e.id === String(params.numero));
  if (!edition) return { notFound: true };
  // `all` vem da mais nova para a mais antiga: anterior = mais antiga, próxima = mais nova.
  const idx = all.findIndex((e) => e.id === edition.id);
  const pick = (x) => (x ? { id: x.id, date: x.date, title: x.title || x.angulo.titulo } : null);
  return { props: { edition, isLatest: idx === 0, prev: pick(all[idx + 1]), next: pick(all[idx - 1]) } };
}

export default function EdicaoPage({ edition, prev, next }) {
  return (
    <SiteLayout title={edition.angulo.titulo} description={edition.pontoCego} current="arquivo" editionNumber={edition.id} path={`/edicoes/${edition.id}`}>
      <div className="wrap">
        <EditionView e={edition} prev={prev} next={next} />
      </div>
    </SiteLayout>
  );
}
