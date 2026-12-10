import { useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import ReaderGreeting from "../components/ReaderGreeting";
import { longDate, shortDate } from "../components/EditionView";
import { getPublished, toCard, cacheHeaders } from "../lib/editions";
import { secoes, site as S } from "../lib/site";
import { trackEvent } from "../lib/analytics";

export async function getServerSideProps({ res }) {
  cacheHeaders(res);
  const all = await getPublished({ limit: 4 });
  // Home só precisa de 4 cartões: busca só essas. A leitura completa fica em /edicoes/[numero].
  return { props: { cards: all.slice(0, 4).map(toCard) } };
}

export default function Home({ cards }) {
  const router = useRouter();

  // Links antigos do site estático (e e-mails já enviados) usavam "#edicao-001", "#assinar"...
  useEffect(() => {
    const h = window.location.hash.replace("#", "");
    let m;
    if ((m = /^edicao-(\d+)$/.exec(h))) router.replace(`/edicoes/${m[1]}`);
    else if ((m = /^tema-([a-z]+)$/.exec(h))) router.replace(`/tema/${m[1]}`);
    else if (["arquivo", "sobre", "assinar"].includes(h)) router.replace(`/${h}`);
  }, [router]);

  const [latest, ...older] = cards;

  return (
    <SiteLayout current="hoje" path="/" description="Newsletter gratuita, 2 vezes por semana: uma história de 6 minutos sobre a psicologia por trás da notícia — o viés, o medo ou o desejo que ninguém contou.">
      <div className="wrap">
        <section className="hero" aria-labelledby="hero-t">
          <ReaderGreeting />
          <span className="kicker">Newsletter gratuita · 2 vezes por semana · leitura de 6 minutos</span>
          <h1 id="hero-t" tabIndex={-1}>{S.heroTitulo}</h1>
          <p className="sub">{S.heroSub}</p>
          {latest && (
            <p className="hero-latest">Na edição mais recente: {latest.title}. <Link href={`/edicoes/${latest.id}`} onClick={() => trackEvent("clique_edicao", { origem: "home-hero", edicao: latest.id })}>Ler essa edição →</Link></p>
          )}
          <SubscribeBox variant="hero" />
          <p className="hero-assinatura">Escrito pela Equipe Ponto Cego, para quem quer entender gente, não só manchete.</p>
        </section>

        {latest && (
          <section className="home-sec" aria-label="Edição mais recente">
            <span className="kicker">Leia a edição mais recente</span>
            <Link className="today" href={`/edicoes/${latest.id}`} onClick={() => trackEvent("clique_edicao", { origem: "home-amostra", edicao: latest.id })}>
              <span className="meta">{latest.categoria ? latest.categoria + " · " : ""}Edição nº {latest.id} · {longDate(latest.date)} · {latest.readMin} min</span>
              <h2>{latest.title}</h2>
              {latest.espelho && <p>{latest.espelho}</p>}
              <p>{latest.pontoCego}</p>
              <span className="go">Ler a edição →</span>
            </Link>
            {older.length > 0 && (
              <>
                <ul className="lista">
                  {older.map((e) => (
                    <li key={e.id}>
                      <Link href={`/edicoes/${e.id}`} onClick={() => trackEvent("clique_edicao", { origem: "home-lista", edicao: e.id })}>
                        <span className="meta">{e.categoria ? e.categoria + " · " : ""}nº {e.id} · {shortDate(e.date)} · {e.readMin} min</span>
                        <h3>{e.title}</h3>
                        {e.pontoCego && <p className="lista-dek">{e.pontoCego}</p>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Link className="mais" href="/arquivo">Ver todas as edições →</Link>
          </section>
        )}

        <SubscribeBox variant="final" />

        <section className="home-sec" aria-label="O que chega na sua caixa de entrada">
          <span className="kicker">Em cada edição</span>
          <ol className="passos">
            {secoes.map((s) => <li key={s.nome}><b>{s.nome}</b><span>{s.texto}</span></li>)}
          </ol>
        </section>
      </div>
    </SiteLayout>
  );
}
