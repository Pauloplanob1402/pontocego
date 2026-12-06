import { useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import ReaderGreeting from "../components/ReaderGreeting";
import { longDate, shortDate } from "../components/EditionView";
import { getPublished, toCard, cacheHeaders } from "../lib/editions";
import { secoes } from "../lib/site";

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
    <SiteLayout current="hoje" path="/">
      <div className="wrap">
        <section className="hero" aria-labelledby="hero-t">
          <ReaderGreeting />
          <span className="kicker">Newsletter</span>
          <h1 id="hero-t" tabIndex={-1}>Todo mundo olha para a mesma notícia. Poucos veem o que realmente está acontecendo.</h1>
          <p className="sub">Uma edição de 5 a 6 minutos com o detalhe psicológico por trás da política, do comportamento e do mundo. Chega sem hora marcada, com o seu nome no topo.</p>
          {latest && latest.espelho && (
            <blockquote className="hero-espelho"><span className="kicker">Espelho do Dia</span><p>{latest.espelho}</p></blockquote>
          )}
          <SubscribeBox variant="hero" />
        </section>

        {latest && (
          <section className="home-sec" aria-label="Edição mais recente">
            <span className="kicker">Leia agora</span>
            <Link className="today" href={`/edicoes/${latest.id}`}>
              <span className="meta">Edição nº {latest.id} · {longDate(latest.date)} · {latest.readMin} min</span>
              <h2>{latest.title}</h2>
              <p>{latest.pontoCego}</p>
              <span className="go">Ler a edição →</span>
            </Link>
            {older.length > 0 && (
              <>
                <ul className="lista">
                  {older.map((e) => (
                    <li key={e.id}>
                      <Link href={`/edicoes/${e.id}`}>
                        <span className="meta">nº {e.id} · {shortDate(e.date)} · {e.readMin} min</span>
                        <h3>{e.title}</h3>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Link className="mais" href="/arquivo">Ver todas as edições →</Link>
          </section>
        )}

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
