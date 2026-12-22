import { site, temas } from "../lib/site";
import { getPublished } from "../lib/editions";

export async function getServerSideProps({ res }) {
  const base = (process.env.NEXT_PUBLIC_APP_URL || site.url).replace(/\/$/, "");
  const eds = await getPublished();
  const fixas = ["/", "/arquivo", "/empresas", "/gente-que-faz", "/personalidade-do-mes", "/trabalhe-com-a-gente", "/sobre", "/padroes-editoriais", "/correcoes", "/assinar", "/termos-de-uso", "/privacidade", ...temas.map((t) => `/tema/${t.id}`)];
  const urls = [...fixas.map((p) => ({ loc: base + p })), ...eds.map((e) => ({ loc: `${base}/edicoes/${e.id}`, lastmod: String(e.date).slice(0, 10) }))];
  const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.write(xml); res.end();
  return { props: {} };
}
export default function Sitemap() { return null; }
