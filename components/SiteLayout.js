import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { site as S, temasMenu } from "../lib/site";

const Ctx = createContext(null);
export const useSite = () => useContext(Ctx);

export default function SiteLayout({ children, title, description, current, editionNumber, path = "/", noindex = false, article = null, ogImage = null }) {
  const [hoje, setHoje] = useState("");
  useEffect(() => { const d = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); setHoje(d.charAt(0).toUpperCase() + d.slice(1)); }, []);
  const [menu, setMenu] = useState(false);
  const [letreiroPausado, setLetreiroPausado] = useState(false);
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
  const og = ogImage || { src: "/og.png", width: 1200, height: 630, type: "image/png", alt: `${S.nome} — ${S.tagline}` };
  const ogSrc = og.src.startsWith("http") ? og.src : url + og.src;
  const A = (href, text, key) => <Link href={href} aria-current={current === key ? "page" : undefined}>{text}</Link>;
  const letreiroItens = [
    { href: "/personalidade-do-mes", rotulo: "Personalidade do Mês:", texto: "Luciano Hang — aprendeu a ler aos 12, a loja aparecia e o dono não" },
    { href: "/edicoes/026", rotulo: "Edição nº 026:", texto: "O 9 que parece desconto — preço em 9 é sempre mais barato?" },
    { href: "/empresas", rotulo: "Empresas:", texto: "histórias de quem saiu do zero e viu o próprio ponto cego" },
    { href: "/empresas/argenta", rotulo: "Argenta:", texto: "o posto que abriu no fim de semana e enxergou o banheiro" },
    { href: "/empresas/wellvin", rotulo: "Wellvin, de Sapiranga:", texto: "a marca que valoriza tempero de verdade e para a gôndola" },
  ];
  const letreiroLista = (copia) => (
    <span className={copia ? "letreiro-copia" : undefined} aria-hidden={copia || undefined} style={{ display: "contents" }}>
      {letreiroItens.map((i) => (
        <Link key={(copia ? "c-" : "") + i.href} href={i.href} tabIndex={copia ? -1 : undefined}><b>{i.rotulo}</b> {i.texto}</Link>
      ))}
    </span>
  );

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
        <meta property="og:image" content={ogSrc} />
        <meta property="og:image:width" content={String(og.width)} />
        <meta property="og:image:height" content={String(og.height)} />
        {og.type && <meta property="og:image:type" content={og.type} />}
        <meta property="og:image:alt" content={og.alt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={fullTitle} />
        <meta name="twitter:description" content={desc} />
        <meta name="twitter:image" content={ogSrc} />
        <meta name="twitter:image:alt" content={og.alt} />
        {article && <meta property="article:published_time" content={String(article.date).slice(0, 10)} />}
        {article?.section && <meta property="article:section" content={article.section} />}
        {path === "/" && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "WebSite", name: S.nome, url, description: desc, inLanguage: "pt-BR",
            publisher: { "@type": "NewsMediaOrganization", name: S.nome, url, email: S.emailContato, sameAs: ["https://instagram.com/newsptcego", "https://facebook.com/ptcego"], logo: { "@type": "ImageObject", url: url + "/logo-512.png", width: 512, height: 512 }, publishingPrinciples: url + "/padroes-editoriais", correctionsPolicy: url + "/correcoes" },
          }).replace(/</g, "\\u003c") }} />
        )}
        <link rel="alternate" type="application/rss+xml" title={`${S.nome} (RSS)`} href={url + "/feed.xml"} />
        {article && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "Article", headline: article.title, description: desc,
            datePublished: String(article.date).slice(0, 10), inLanguage: "pt-BR", mainEntityOfPage: url + path,
            image: url + "/og.png", author: { "@type": "Organization", name: "Equipe Ponto Cego", url: url + "/sobre" }, publisher: { "@type": "NewsMediaOrganization", name: S.nome, url, logo: { "@type": "ImageObject", url: url + "/logo-512.png", width: 512, height: 512 }, publishingPrinciples: url + "/padroes-editoriais", correctionsPolicy: url + "/correcoes" },
            // Edição com cadastro: avisa o Google que o resto exige e-mail (o corte não é "cloaking"). cssSelector = .gate-card.
            ...(article.gated ? { isAccessibleForFree: false, hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".gate-card" } } : {}),
          }).replace(/</g, "\\u003c") }} />
        )}
      </Head>
      <a className="skip" href="#app">Ir para o conteúdo</a>
      <div className={"letreiro" + (letreiroPausado ? " pausado" : "")} aria-label="Destaques do Ponto Cego">
        <span className="letreiro-rotulo" aria-hidden="true">Destaques</span>
        <div className="letreiro-janela">
          <div className="letreiro-trilho">
            {letreiroLista(false)}
            {letreiroLista(true)}
          </div>
        </div>
        <button type="button" className="letreiro-pausa" aria-pressed={letreiroPausado} aria-label={letreiroPausado ? "Continuar o letreiro de destaques" : "Pausar o letreiro de destaques"} onClick={() => setLetreiroPausado((v) => !v)}>{letreiroPausado ? "Continuar" : "Pausar"}</button>
      </div>
      <header className="site-header">
        <div className="dateline"><div className="wrap dateline-in"><span>{hoje || "\u00a0"}</span><span className="dateline-cad">Newsletter gratuita · 2 vezes por semana · leitura de 6 minutos</span><span className="dateline-ed">{editionNumber ? `Edição nº ${editionNumber}` : S.dominio}</span></div></div>
        <div className="wrap masthead">
          <div className="mast-side mast-left"><span className="mast-tag">{S.tagline}</span></div>
          <Link className="nameplate" href="/" aria-label={`${S.nome}, início`}><img className="logo-mark" src="/logo.svg" alt="" width="40" height="40" /><span>{S.nome}</span></Link>
          <div className="mast-side mast-right">
            <Link className="btn sm" href="/assinar">Assinar grátis</Link>
            <button className="menu-btn" onClick={(e) => { e.stopPropagation(); setMobile((m) => !m); }} aria-expanded={mobile} aria-controls="mnav">{mobile ? "Fechar" : "Menu"}</button>
          </div>
        </div>
        <div className="sectionbar"><div className="wrap">
          <nav className="nav" aria-label="Seções">
            {A("/", "Início", "hoje")}
            {temasMenu.map((t) => <Link key={t.id} href={`/tema/${t.id}`} aria-current={current === "tema" ? undefined : undefined}>{t.nome}</Link>)}
            {A("/arquivo", "Arquivo", "arquivo")}
            {A("/empresas", "Empresas", "empresas")}
            {A("/gente-que-faz", "Gente que faz", "gente-que-faz")}
            {A("/personalidade-do-mes", "Personalidade do Mês", "personalidade-do-mes")}
          </nav>
          {mobile && (
            <nav className="mnav" id="mnav" aria-label="Principal (mobile)">
              {A("/", "Edição mais recente", "hoje")}
              {A("/arquivo", "Arquivo", "arquivo")}
              {A("/empresas", "Empresas", "empresas")}
              {A("/gente-que-faz", "Gente que faz", "gente-que-faz")}
              {A("/personalidade-do-mes", "Personalidade do Mês", "personalidade-do-mes")}
              {A("/trabalhe-com-a-gente", "Trabalhe com a gente", "trabalhe-com-a-gente")}
              <span className="mlabel">Seções</span>
              <div className="temas">{temasMenu.map((t) => <Link key={t.id} href={`/tema/${t.id}`}>{t.nome}</Link>)}</div>
            </nav>
          )}
        </div></div>
      </header>
      <main id="app" tabIndex={-1}><div className="view">{children}</div></main>
      <footer id="footer">
        <div className="wrap">
          <div className="f-mast">
            <Link className="logo" href="/"><img className="logo-mark" src="/logo.svg" alt="" width="32" height="32" /><span>{S.nome}</span></Link>
            <p className="fdesc">{S.tagline} Newsletter gratuita, 2 vezes por semana, escrita pela Equipe Ponto Cego.</p>
            <p className="fdesc"><strong>Siga nas redes sociais:</strong> <a href="https://instagram.com/newsptcego" target="_blank" rel="noopener" style={{ color: "var(--ink)", fontWeight: 700, textUnderlineOffset: 3 }}>Instagram @newsptcego</a> · <a href="https://facebook.com/ptcego" target="_blank" rel="noopener" style={{ color: "var(--ink)", fontWeight: 700, textUnderlineOffset: 3 }}>Facebook</a></p>
            <p className="fdesc">Ainda não quer deixar o e-mail? Siga o <a href="https://facebook.com/ptcego" target="_blank" rel="noopener" style={{ color: "var(--ink)", fontWeight: 700, textUnderlineOffset: 3 }}>Ponto Cego no Facebook</a> e responda à pergunta de cada edição nos comentários.</p>
          </div>
          <div className="f-cols">
            <nav aria-label="Seções"><h2>Seções</h2>{temasMenu.map((t) => <Link key={t.id} href={`/tema/${t.id}`}>{t.nome}</Link>)}<Link href="/arquivo">Arquivo de edições</Link><Link href="/empresas">Empresas que enxergam</Link><Link href="/gente-que-faz">Gente que faz história</Link><Link href="/personalidade-do-mes">Personalidade do Mês</Link></nav>
            <nav aria-label="Institucional"><h2>Institucional</h2><Link href="/sobre">Sobre a equipe</Link><Link href="/trabalhe-com-a-gente">Trabalhe com a gente</Link><Link href="/padroes-editoriais">Padrões editoriais</Link><Link href="/correcoes">Correções</Link><Link href="/assinar">Assinar grátis</Link></nav>
            <nav aria-label="Transparência e contato"><h2>Transparência</h2><Link href="/privacidade">Privacidade</Link><Link href="/termos-de-uso">Termos de uso</Link><a href={`mailto:${S.emailContato}`}>{S.emailContato}</a></nav>
          </div>
          <p className="cross-invite">Tem pai, mãe ou alguém com 60+ que quer notícia sem gritaria, com letra grande e botão de ouvir? <a href="https://vozdamanha.com.br/?origem=ponto-cego-rodape">Conheça o Voz da Manhã</a>. Cadastro separado, só se a pessoa quiser.</p>
          <div className="fbase">
            <span>© {new Date().getFullYear()} {S.nome} · {S.dominio}</span>
            <span>Escrito pela Equipe Ponto Cego · <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a></span>
          </div>
        </div>
      </footer>
      <div className="toast" id="toast" role="status" aria-live="polite" hidden={!toast}>{toast}</div>
    </Ctx.Provider>
  );
}
