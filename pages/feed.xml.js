// Feed RSS das edições publicadas. Só título, ponto cego e link (a leitura completa fica no site).
import { site } from "../lib/site";
import { getPublished } from "../lib/editions";

const esc = (t) => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function getServerSideProps({ res }) {
  const base = (process.env.NEXT_PUBLIC_APP_URL || site.url).replace(/\/$/, "");
  const eds = (await getPublished({ limit: 30 }));
  const items = eds.map((e) => {
    const link = `${base}/edicoes/${e.id}`;
    const titulo = e.title || e.angulo.titulo;
    return `    <item><title>${esc(titulo)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><pubDate>${new Date(String(e.date).slice(0, 10) + "T12:00:00Z").toUTCString()}</pubDate><description>${esc(e.pontoCego)}</description></item>`;
  }).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
    <title>${esc(site.nome)}</title><link>${base}</link><description>${esc(site.tagline)}</description><language>pt-BR</language>
${items}
</channel></rss>`;
  res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=86400");
  res.write(xml); res.end();
  return { props: {} };
}

export default function Feed() { return null; }
