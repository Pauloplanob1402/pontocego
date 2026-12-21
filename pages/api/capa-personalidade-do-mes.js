import { createHash } from "crypto";
import { CAPA_LUCIANO_JPEG_BASE64, CAPA_LUCIANO_WEBP_BASE64 } from "../../lib/capaLuciano";

// Capa v3: nome novo para não herdar cache da rota antiga.
// Foto: Anderson Riedel/PR, CC BY 2.0, via Wikimedia Commons (recorte).
export default function handler(req, res) {
  const querWebp = String(req.headers.accept || "").includes("image/webp");
  const imagem = Buffer.from(querWebp ? CAPA_LUCIANO_WEBP_BASE64 : CAPA_LUCIANO_JPEG_BASE64, "base64");
  const etag = '"' + createHash("sha256").update(imagem).digest("hex") + '"';
  res.setHeader("Content-Type", querWebp ? "image/webp" : "image/jpeg");
  res.setHeader("Content-Length", String(imagem.length));
  res.setHeader("ETag", etag);
  res.setHeader("X-Capa-Versao", "v3-2026-12-21");
  res.setHeader("Vary", "Accept");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  if (req.headers["if-none-match"] === etag) return res.status(304).end();
  if (req.method === "HEAD") return res.status(200).end();
  return res.status(200).send(imagem);
}
