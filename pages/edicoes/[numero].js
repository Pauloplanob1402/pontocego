import SiteLayout from "../../components/SiteLayout";
import EditionView from "../../components/EditionView";
import { getPublished, cacheHeaders } from "../../lib/editions";

export async function getServerSideProps({ params, res }) {
  cacheHeaders(res);
  const all = await getPublished();
  const edition = all.find((e) => e.id === String(params.numero));
  if (!edition) return { notFound: true };
  return { props: { edition, isLatest: all[0]?.id === edition.id } };
}

export default function EdicaoPage({ edition }) {
  return (
    <SiteLayout title={edition.angulo.titulo} description={edition.pontoCego} current="arquivo" editionNumber={edition.id} path={`/edicoes/${edition.id}`}>
      <EditionView e={edition} />
    </SiteLayout>
  );
}
