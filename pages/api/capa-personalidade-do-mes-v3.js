// Compatibilidade: a capa virou asset público estático leve.
export default function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.setHeader("X-Capa-Versao", "v3-static-2026-12-21");
  return res.redirect(307, "/capa-personalidade-do-mes-v3.svg");
}
