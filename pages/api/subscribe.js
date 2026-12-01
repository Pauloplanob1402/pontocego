// Cadastro de leitores (formulário do site). POST { email, nome?, website } — "website" é a isca anti-robô.
import { subscribeFromSite, cleanEmail, cleanName, EMAIL_RE } from "../../lib/subscribers";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false }); }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (body.website) return res.status(200).json({ ok: true, pending: true }); // robôs preenchem, pessoas não

  const email = cleanEmail(body.email);
  if (email.length > 254 || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, erro: "email_invalido" });

  try {
    const r = await subscribeFromSite({ email, nome: cleanName(body.nome) });
    return res.status(200).json({ ok: true, pending: r.pending });
  } catch (err) {
    console.error("Erro em /api/subscribe:", err.message);
    return res.status(500).json({ ok: false, erro: "falha_no_cadastro" });
  }
}
