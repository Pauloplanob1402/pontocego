// Edição completa, só para assinante ativo (cookie pc_leitor). A página pública leva apenas o teaser; quem tem
// acesso busca o resto aqui. Resposta sempre "private, no-store": nunca pode ficar guardada na CDN.
import { leitorAtivo, limparAcesso, muroAtivo } from "../../lib/leitor";
import { getEditionByNumber } from "../../lib/editions";
import { unmark } from "../../lib/newsletter/teaser";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vary", "Cookie");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ ok: false }); }

  const n = String(req.query.n || "");
  if (!/^[0-9A-Za-z-]{1,12}$/.test(n)) return res.status(400).json({ ok: false });

  if (muroAtivo()) {
    const leitor = await leitorAtivo(req);
    if (!leitor) { limparAcesso(req, res); return res.status(401).json({ ok: false, erro: "sem_acesso" }); }
  }
  const edition = await getEditionByNumber(n);
  if (!edition) return res.status(404).json({ ok: false });
  return res.status(200).json({ ok: true, edition: unmark(edition) });
}
