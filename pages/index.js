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

// Chamada da edição mais recente com número e data reais (vindos do banco): "Edição nº 029, terça 22/12: título. A próxima sai sexta."
// O dia da próxima é o próximo dia da grade (terça/sexta) depois da data da edição, sem inventar data.
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
function chamadaEdicao(latest) {
  const d = new Date(String(latest.date).slice(0, 10) + "T12:00:00");
  if (Number.isNaN(d.getTime())) return <>Edição nº {latest.id}: <b>{latest.title}</b>.</>;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  let proxima = "";
  for (let i = 1; i <= 7 && !proxima; i++) {
    const n = new Date(d); n.setDate(d.getDate() + i);
    if (n.getDay() === 2 || n.getDay() === 5) proxima = DIAS[n.getDay()];
  }
  const titulo = String(latest.title || "");
  const ponto = /[.!?…]$/.test(titulo) ? "" : ".";
  return <>Edição nº {latest.id}, {DIAS[d.getDay()]} {dd}/{mm}: <b>{titulo}</b>{ponto} A próxima sai {proxima}.</>;
}

export async function getServerSideProps({ res }) {
  cacheHeaders(res);
  const all = await getPublished({ limit: 7 });
  // Home só precisa de 4 cartões: busca só essas. A leitura completa fica em /edicoes/[numero].
  return { props: { cards: all.slice(0, 7).map(toCard) } };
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

  const [latest, ...rest] = cards;
  const older = rest.slice(0, 3);
  const arquivo = rest.slice(3);

  return (
    <SiteLayout current="hoje" path="/" description="Newsletter gratuita, 2 vezes por semana: uma história de 6 minutos sobre a psicologia por trás da notícia — o viés, o medo ou o desejo que ninguém contou.">
      <div className="wrap">
        <section className="hero" aria-labelledby="hero-t">
          <ReaderGreeting />
          <p className="boas-vindas"><b>Chegou agora? Sem pressa.</b> Comece por uma pergunta. O cadastro vem depois, só se você gostar.</p>
          <span className="kicker">Newsletter gratuita · 2 vezes por semana · leitura de 6 minutos</span>
          <h1 id="hero-t" tabIndex={-1}>{S.heroTitulo}</h1>
          <p className="sub">{S.heroSub}</p>
          {latest && (
            <>
              <p className="hero-latest">{chamadaEdicao(latest)}</p>
              <div className="chegada-cta">
                <Link className="btn chegada-principal" href={`/edicoes/${latest.id}`} onClick={() => trackEvent("clique_edicao", { origem: "home-chegada", edicao: latest.id })}>Ler a edição mais recente →</Link>
                <Link className="btn btn-ghost" href={`/edicoes/${latest.id}?ouvir=1`} onClick={() => trackEvent("clique_ouvir", { origem: "home-chegada", edicao: latest.id })}>Ouvir a edição</Link>
              </div>
              <ol className="passos-chegada" aria-label="Como começar">
                <li><b>1</b> Leia em 6 minutos</li>
                <li><b>2</b> Responda a pergunta</li>
                <li><b>3</b> Gostou? Receba grátis</li>
              </ol>
            </>
          )}
          <p className="hero-assinatura">Escrito pela Equipe Ponto Cego, para quem quer entender gente, não só manchete.</p>
        </section>


        {latest && (
          <section className="home-sec frontpage" aria-label="Primeira página">
            <div className="fp-head"><span className="kicker">Primeira página</span><span className="fp-note">A edição mais recente e as anteriores</span></div>
            <div className="fp-grid"><div className="fp-lead">
            <Link className="today" href={`/edicoes/${latest.id}`} onClick={() => trackEvent("clique_edicao", { origem: "home-amostra", edicao: latest.id })}>
              <span className="meta">{latest.categoria ? latest.categoria + " · " : ""}Edição nº {latest.id} · {longDate(latest.date)} · {latest.readMin} min</span>
              <h2>{latest.title}</h2>
              {latest.espelho && <p>{latest.espelho}</p>}
              <p>{latest.pontoCego}</p>
              <span className="go">Ler a edição →</span>
            </Link>
            </div>{older.length > 0 && (
              <div className="fp-side"><span className="kicker">Edições anteriores</span>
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
              </div>
            )}</div>
            {arquivo.length > 0 && (
              <div className="fp-archive"><span className="kicker">Do arquivo</span>
                <ul className="lista lista-cols">
                  {arquivo.map((e) => (
                    <li key={e.id}>
                      <Link href={`/edicoes/${e.id}`} onClick={() => trackEvent("clique_edicao", { origem: "home-arquivo", edicao: e.id })}>
                        <span className="meta">{e.categoria ? e.categoria + " · " : ""}nº {e.id} · {shortDate(e.date)} · {e.readMin} min</span>
                        <h3>{e.title}</h3>
                        {e.pontoCego && <p className="lista-dek">{e.pontoCego}</p>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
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
