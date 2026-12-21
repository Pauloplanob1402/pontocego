import { CAPA_LUCIANO_JPEG_BASE64, CAPA_LUCIANO_WEBP_BASE64 } from "../../lib/capaLuciano";

// Serve a capa aprovada (1080x1350) para a página e para a prévia de compartilhamento.
// Navegador que aceita WebP recebe WebP; prévia/crawler sem esse aceite recebe JPEG.
// Foto da capa: Anderson Riedel/PR, CC BY 2.0, via Wikimedia Commons (recorte).
export default function handler(req, res) {
  const querWebp = String(req.headers.accept || "").includes("image/webp");
  const imagem = Buffer.from(querWebp ? CAPA_LUCIANO_WEBP_BASE64 : CAPA_LUCIANO_JPEG_BASE64, "base64");
  res.setHeader("Content-Type", querWebp ? "image/webp" : "image/jpeg");
  res.setHeader("Content-Length", String(imagem.length));
  res.setHeader("Vary", "Accept");
  res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000");
  if (req.method === "HEAD") return res.status(200).end();
  return res.status(200).send(imagem);
}
