import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { site as S, temas } from "../lib/site";

const Ctx = createContext(null);
export const useSite = () => useContext(Ctx);

export default function SiteLayout({ children, title, description, current, editionNumber, path = "/", noindex = false, article = null }) {
  const [hoje, setHoje] = useState("");
  useEffect(() => { const d = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); setHoje(d.charAt(0).toUpperCase() + d.slice(1)); }, []);
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [toast, setToastText] = useState("");
  const [sub, setSub] = useState({ done: false, email: "", nome: "", pending: false });
  const timer = useRef(null);

  useEffect(() => { setMenu(false); setMobile(false); }, [path]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") { setMenu(false); setMobile(false); } };
    const onClick = (e) => { if (!e.target.closest(".dd")) setMenu(false); };
    document.addEventListener("keydown", onKey); document.addEventListener("click", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  const showToast = useCallback((t) => {
    setToastText(t); clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastText(""), 2600);
  }, []);
  const copy = useCallback((text, msg) => {
    const done = () => showToast(msg || "Copiado.");
    const fallback = () => {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { showToast("Selecione o texto e copie."); } ta.remove();
    };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
  }, [showToast]);

  const fullTitle = title ? `${title} · ${S.nome}` : `${S.nome} — ${S.tagline}`;
  const descBruta = description || "Newsletter gratuita, 2 vezes por semana: uma história de 6 minutos sobre a psicologia por trás da notícia.";
  const desc = descBruta.length > 180 ? descBruta.slice(0, 177).trimEnd() + "…" : descBruta;
  const url = (process.env.NEXT_PUBLIC_APP_URL || S.url).replace(/\/$/, "");
  const A = (href, text, key) => <Link href={href} aria-current={current === key ? "page" : undefined}>{text}</Link>;

  return (
    <Ctx.Provider value={{ sub, setSub, showToast, copy }}>
      <Head>
        <title>{fullTitle}</title>
        <meta name="description" content={desc} />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="canonical" href={url + path} />
        {noindex && <meta name="robots" content="noindex, nofollow" />}
        <meta property="og:type" content={article ? "article" : "website"} />
        <meta property="og:locale" content="pt_BR" />
        <meta property="og:site_name" content={S.nome} />
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={url + path} />
        <meta property="og:image" content={url + "/og.png"} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`${S.nome} — ${S.tagline}`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={fullTitle} />
        <meta name="twitter:description" content={desc} />
        <meta name="twitter:image" content={url + "/og.png"} />
        <meta name="twitter:image:alt" content={`${S.nome} — ${S.tagline}`} />
        {article && <meta property="article:published_time" content={String(article.date).slice(0, 10)} />}
        {article?.section && <meta property="article:section" content={article.section} />}
        {path === "/" && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "WebSite", name: S.nome, url, description: desc, inLanguage: "pt-BR",
            publisher: { "@type": "Organization", name: "Equipe Ponto Cego", url, email: S.emailContato },
          }).replace(/</g, "\\u003c") }} />
        )}
        <link rel="alternate" type="application/rss+xml" title={`${S.nome} (RSS)`} href={url + "/feed.xml"} />
        {article && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "Article", headline: article.title, description: desc,
            datePublished: String(article.date).slice(0, 10), inLanguage: "pt-BR", mainEntityOfPage: url + path,
            image: url + "/og.png", author: { "@type": "Organization", name: "Equipe Ponto Cego" }, publisher: { "@type": "Organization", name: S.nome, url },
            // Edição com cadastro: avisa o Google que o resto exige e-mail (o corte não é "cloaking"). cssSelector = .gate-card.
            ...(article.gated ? { isAccessibleForFree: false, hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".gate-card" } } : {}),
          }).replace(/</g, "\\u003c") }} />
        )}
      </Head>
      <a className="skip" href="#app">Ir para o conteúdo</a>
      <header className="site-header">
        <div className="dateline"><div className="wrap dateline-in"><span>{hoje || "\u00a0"}</span><span className="dateline-cad">Newsletter gratuita · 2 vezes por semana · leitura de 6 minutos</span></div></div>
        <div className="wrap">
          <div className="hbar">
            <Link className="logo" href="/" aria-label={`${S.nome}, início`}><img className="logo-mark" src="/logo.svg" alt="" width="32" height="32" /><span>{S.nome}</span></Link>
            <nav className="nav" aria-label="Principal">
              {A("/", "Hoje", "hoje")}
              {A("/arquivo", "Arquivo", "arquivo")}
              <div className="dd">
                <button onClick={(e) => { e.stopPropagation(); setMenu((m) => !m); }} aria-expanded={menu} aria-haspopup="true" aria-current={current === "tema" ? "page" : undefined}>Temas ▾</button>
                {menu && <div className="menu">{temas.map((t) => <Link key={t.id} href={`/tema/${t.id}`}>{t.nome}</Link>)}</div>}
              </div>
              {A("/sobre", "Sobre", "sobre")}
            </nav>
            <div className="hright">
              <Link className="btn sm" href="/assinar">Assinar</Link>
              <button className="menu-btn" onClick={(e) => { e.stopPropagation(); setMobile((m) => !m); }} aria-expanded={mobile} aria-controls="mnav">{mobile ? "Fechar" : "Menu"}</button>
            </div>
          </div>
          {mobile && (
            <nav className="mnav" id="mnav" aria-label="Principal (mobile)">
              {A("/", "Edição de hoje", "hoje")}
              {A("/arquivo", "Arquivo", "arquivo")}
              {A("/sobre", "Sobre", "sobre")}
              {A("/padroes-editoriais", "Padrões editoriais", "padroes")}
              <span className="mlabel">Temas</span>
              <div className="temas">{temas.map((t) => <Link key={t.id} href={`/tema/${t.id}`}>{t.nome}</Link>)}</div>
            </nav>
          )}
        </div>
      </header>
      <main id="app" tabIndex={-1}><div className="view">{children}</div></main>
      <footer id="footer">
        <div className="wrap">
          <div className="f">
            <Link className="logo" href="/"><img className="logo-mark" src="/logo.svg" alt="" width="32" height="32" /><span>{S.nome}</span></Link>
            <nav aria-label="Rodapé">
              <Link href="/arquivo">Arquivo</Link><Link href="/sobre">Sobre</Link><Link href="/padroes-editoriais">Padrões editoriais</Link><Link href="/assinar">Assinar grátis</Link>
            </nav>
          </div>
          <p className="fdesc">Ponto Cego — a psicologia por trás da notícia, 2 vezes por semana.<br />Escrito pela Equipe Ponto Cego. Fale com a gente: <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a></p>
          <div className="fbase">
            <span>© {new Date().getFullYear()} {S.nome}</span>
            <span><Link href="/termos-de-uso">Termos</Link> · <Link href="/privacidade">Privacidade</Link> · <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a></span>
          </div>
        </div>
      </footer>
      <div className="toast" id="toast" role="status" aria-live="polite" hidden={!toast}>{toast}</div>
    </Ctx.Provider>
  );
}
