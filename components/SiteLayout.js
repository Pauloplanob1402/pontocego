import Head from 'next/head';
import Link from 'next/link';
import { BRAND } from '../lib/brand';

const NAV = [
  { key: 'inicio', href: '/', label: 'Início' },
  { key: 'edicoes', href: '/edicoes', label: 'Arquivo' },
  { key: 'sobre', href: '/sobre', label: 'Sobre' },
  { key: 'assine', href: '/#assine', label: 'Assine' },
];

export default function SiteLayout({ title, description, active, children, ogImage = '/og-image.png', noindex = false, path = '' }) {
  const canonical = `${BRAND.url}${path}`;
  const img = ogImage.startsWith('http') ? ogImage : `${BRAND.url}${ogImage}`;
  const desc = description || BRAND.descricao;
  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <Head>
        <title>{title || `${BRAND.nome} — ${BRAND.tagline}`}</title>
        <meta name="description" content={desc} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        {path !== undefined && <link rel="canonical" href={canonical} />}
        {noindex && <meta name="robots" content="noindex, nofollow" />}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={BRAND.nome} />
        <meta property="og:title" content={title || BRAND.nome} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={canonical} />
        <meta property="og:image" content={img} />
        <meta property="og:locale" content="pt_BR" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title || BRAND.nome} />
        <meta name="twitter:description" content={desc} />
        <meta name="twitter:image" content={img} />
      </Head>

      <div className="wrap">
        <div className="topbar">
          <span style={{ textTransform: 'capitalize' }}>{hoje}</span>
          <span className="mid">Uma edição por dia, de manhã</span>
          <span>{BRAND.dominio}</span>
        </div>
        <header className="brand">
          <Link href="/" className="logo">{BRAND.nome}</Link>
          <p className="tagline">{BRAND.tagline}</p>
        </header>
        <nav className="nav" aria-label="Principal">
          {NAV.map((n) => (
            <Link key={n.key} href={n.href} className={active === n.key ? 'active' : ''}>{n.label}</Link>
          ))}
        </nav>
      </div>

      <main className="wrap view">{children}</main>

      <footer>
        <div className="wrap">
          <div className="f">
            <div>
              <Link href="/" className="logo">{BRAND.nome}</Link>
              <p style={{ marginTop: 8 }}>{BRAND.tagline}</p>
            </div>
            <nav aria-label="Rodapé">
              <Link href="/edicoes">Arquivo</Link>
              <Link href="/sobre">Sobre</Link>
              <Link href="/#assine">Assine</Link>
              <a href={`mailto:${BRAND.emailContato}`}>{BRAND.emailContato}</a>
            </nav>
          </div>
          <div className="fbase">
            <span>© {new Date().getFullYear()} {BRAND.nome} · {BRAND.dominio}</span>
            <span>
              <Link href="/termos-de-uso">Termos de uso</Link> · <Link href="/politica-de-privacidade">Privacidade</Link>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
