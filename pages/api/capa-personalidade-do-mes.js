import { CAPA_LUCIANO_JPEG_BASE64 } from "../../lib/capaLuciano";

// Serve a capa aprovada (JPEG 1080x1350) para a página e para a prévia de compartilhamento.
// Foto da capa: Anderson Riedel/PR, CC BY 2.0, via Wikimedia Commons (recorte).
export default function handler(req, res) {
  const jpeg = Buffer.from(CAPA_LUCIANO_JPEG_BASE64, "base64");
  res.setHeader("Content-Type", "image/jpeg");
  res.setHeader("Content-Length", String(jpeg.length));
  res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000");
  if (req.method === "HEAD") return res.status(200).end();
  return res.status(200).send(jpeg);
}
