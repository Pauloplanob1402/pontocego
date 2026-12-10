import { site } from "../lib/site";
export async function getServerSideProps({ res }) {
  const base = (process.env.NEXT_PUBLIC_APP_URL || site.url).replace(/\/$/, "");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.write(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\nDisallow: /confirmado\nDisallow: /indicar\n\nSitemap: ${base}/sitemap.xml\n`);
  res.end();
  return { props: {} };
}
export default function Robots() { return null; }
