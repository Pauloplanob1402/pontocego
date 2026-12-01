// Moldura das páginas públicas geradas pelo Next (edição compartilhada, termos, privacidade).
// A home, o arquivo, o "sobre" e o "assinar" ficam no site estático em public/site.
import Head from 'next/head';

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://ptcego.com.br').replace(/\/$/, '');

export default function SiteLayout({ title, description, children }) {
  const pageTitle = title || 'Ponto Cego';
  const desc = description || 'O detalhe psicológico por trás do que move o mundo, todo dia.';
  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={desc} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#F9F7F2" />
        <meta property="og:site_name" content="Ponto Cego" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={desc} />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,700;0,900;1,400;1,700&display=swap"
        />
      </Head>
      <div className="pc">
        <header className="pc-head">
          <a href="/" className="pc-brand">
            Ponto <span>Cego</span>
          </a>
          <p>O detalhe psicológico por trás do que move o mundo, todo dia.</p>
        </header>
        <main>{children}</main>
        <footer className="pc-foot">
          <a href="/#arquivo">Arquivo</a> · <a href="/#assinar">Assinar</a> · <a href="/termos-de-uso">Termos de uso</a> ·{' '}
          <a href="/politica-de-privacidade">Privacidade</a>
          <div>© {new Date().getFullYear()} Ponto Cego · ptcego.com.br</div>
        </footer>
      </div>
      <style jsx global>{`
        :root { --paper:#F9F7F2; --paper-2:#F0ECE1; --ink:#141413; --ink-2:#57554E; --navy:#1E3A5F; --terra:#B84A27; --rule:#DCD6C8; }
        body { margin:0; background:var(--paper); color:var(--ink); font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif; line-height:1.65; }
        .pc a { color:var(--navy); }
        .pc-head { text-align:center; padding:28px 16px 16px; border-bottom:3px double var(--ink); max-width:760px; margin:0 auto; }
        .pc-brand { font:900 2.4rem 'Playfair Display',Georgia,serif; color:var(--ink) !important; text-decoration:none; }
        .pc-brand span { color:var(--terra); }
        .pc-head p { margin:6px 0 0; font-style:italic; color:var(--ink-2); font-family:'Playfair Display',Georgia,serif; }
        .pc .tight { padding:28px 16px 40px; }
        .pc .wrap { max-width:720px; margin:0 auto; }
        .pc .eyebrow { font:600 .7rem Inter,sans-serif; letter-spacing:.14em; text-transform:uppercase; color:var(--navy); }
        .pc h1, .pc h2, .pc h3 { font-family:'Playfair Display',Georgia,serif; line-height:1.2; }
        .pc .lede { color:var(--ink-2); font-size:1.1rem; }
        .pc .btn { display:inline-block; background:var(--terra); color:#fff !important; padding:.75em 1.5em; border-radius:2px; text-decoration:none; font-weight:600; }
        .pc img { max-width:100%; height:auto; }
        .pc-foot { text-align:center; font-size:.8rem; color:var(--ink-2); padding:24px 16px 40px; border-top:1px solid var(--rule); max-width:760px; margin:0 auto; }
        .pc-foot a { color:var(--ink-2) !important; }
      `}</style>
    </>
  );
}
