// Sitemap gerado dinamicamente em /sitemap.xml (sem precisar de arquivo estático).
// Next.js Pages Router não tem um gerador de sitemap pronto (isso é recurso do App
// Router), então esta página nunca renderiza nada — ela só escreve XML na resposta e
// encerra, dentro de getServerSideProps. Ver README item 15.
//

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.ptcego.com.br').replace(/\/$/, '');

// Páginas públicas e permanentes do site. `changefreq`/`priority` são só uma dica para
// os buscadores, não uma garantia.
const STATIC_PAGES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/edicoes', changefreq: 'daily', priority: '0.8' },
  { path: '/sobre', changefreq: 'monthly', priority: '0.6' },
  { path: '/termos-de-uso', changefreq: 'yearly', priority: '0.2' },
  { path: '/politica-de-privacidade', changefreq: 'yearly', priority: '0.2' },
];

function buildSitemap(editions = []) {
  const today = new Date().toISOString().split('T')[0];
  const urls = STATIC_PAGES.map(
    (page) => `  <url>
    <loc>${SITE_URL}${page.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
  ).join('\n');
  const editionUrls = editions
    .map((e) => `  <url>
    <loc>${SITE_URL}/edicoes/${e.id}</loc>
    <lastmod>${(e.sent_at || today).split('T')[0]}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.6</priority>
  </url>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}${editionUrls ? '\n' + editionUrls : ''}
</urlset>`;
}

export async function getServerSideProps({ res }) {
  let editions = [];
  try {
    const { createAdminClient } = await import('../lib/supabase/adminClient');
    const { data } = await createAdminClient().from('newsletters').select('id, sent_at').eq('status', 'sent').order('sent_at', { ascending: false }).limit(500);
    editions = data || [];
  } catch (err) {
    console.error('Sitemap sem edições:', err.message);
  }
  res.setHeader('Content-Type', 'application/xml');
  // Cache de 1h na borda da Vercel — o sitemap muda raríssimo, não precisa gerar a
  // cada acesso do Google.
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.write(buildSitemap(editions));
  res.end();

  return { props: {} };
}

// Nunca chega a renderizar — getServerSideProps encerra a resposta antes.
export default function Sitemap() {
  return null;
}
