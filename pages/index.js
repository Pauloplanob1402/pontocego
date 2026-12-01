import { useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import EditionView from "../components/EditionView";
import SubscribeBox from "../components/SubscribeBox";
import { getPublished, cacheHeaders } from "../lib/editions";

export async function getServerSideProps({ res }) {
  cacheHeaders(res);
  const all = await getPublished();
  return { props: { edition: all[0] || null } };
}

export default function Home({ edition }) {
  const router = useRouter();

  // Links antigos do site estático (e e-mails já enviados) usavam "#edicao-001", "#assinar"...
  useEffect(() => {
    const h = window.location.hash.replace("#", "");
    let m;
    if ((m = /^edicao-(\d+)$/.exec(h))) router.replace(`/edicoes/${m[1]}`);
    else if ((m = /^tema-([a-z]+)$/.exec(h))) router.replace(`/tema/${m[1]}`);
    else if (["arquivo", "sobre", "assinar"].includes(h)) router.replace(`/${h}`);
  }, [router]);

  if (!edition) {
    return (
      <SiteLayout current="hoje" path="/">
        <div className="wrap">
          <div className="pagehead"><span className="kicker">Em breve</span><h1 tabIndex={-1}>A primeira edição está a caminho</h1><p className="muted">Deixe seu e-mail e receba assim que sair.</p></div>
          <div style={{ maxWidth: "44rem", margin: "0 auto" }}><SubscribeBox variant="final" /></div>
        </div>
      </SiteLayout>
    );
  }
  return (
    <SiteLayout title={edition.angulo.titulo} description={edition.pontoCego} current="hoje" editionNumber={edition.id} path="/">
      <EditionView e={edition} />
    </SiteLayout>
  );
}
