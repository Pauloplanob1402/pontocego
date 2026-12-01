import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { site as S, temas } from "../lib/site";

const Ctx = createContext(null);
export const useSite = () => useContext(Ctx);

export default function SiteLayout({ children, title, description, current, editionNumber, path = "/", noindex = false }) {
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [toast, setToastText] = useState("");
  const [sub, setSub] = useState({ done: false, email: "", pending: false });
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
  const desc = description || "O detalhe psicológico por trás do que move o mundo, todo dia. Newsletter diária sobre política, tecnologia, comportamento, cultura e mundo.";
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
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={S.nome} />
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={url + path} />
        <meta property="og:image" content={url + "/og.png"} />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <a className="skip" href="#app">Ir para o conteúdo</a>
      <header className="site-header">
        <div className="wrap">
          <div className="hbar">
            <Link className="logo" href="/" aria-label={`${S.nome}, início`}>{S.nome}</Link>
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
            <div><Link className="logo" href="/">{S.nome}</Link><p style={{ marginTop: 8, maxWidth: "24rem" }}>{S.tagline}</p></div>
            <nav aria-label="Rodapé">
              <Link href="/">Edição de hoje</Link><Link href="/arquivo">Arquivo</Link><Link href="/sobre">Sobre</Link><Link href="/assinar">Assinar</Link>
            </nav>
          </div>
          <div className="fbase">
            <span>© {new Date().getFullYear()} {S.nome} · {S.dominio}</span>
            <span><Link href="/termos-de-uso">Termos</Link> · <Link href="/privacidade">Privacidade</Link> · <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a></span>
          </div>
        </div>
      </footer>
      <div className="toast" id="toast" role="status" aria-live="polite" hidden={!toast}>{toast}</div>
    </Ctx.Provider>
  );
}
