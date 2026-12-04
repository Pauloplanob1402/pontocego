// Cadastro de leitores (formulário do site). POST { email, nome, pc_isca } — nome é obrigatório; "pc_isca" é a isca anti-robô.
import { subscribeFromSite, cleanEmail, cleanName, isValidName, firstName, EMAIL_RE } from "../../lib/subscribers";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false }); }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (body.pc_isca) { // robôs preenchem, pessoas não. Nunca diz que cadastrou sem ter cadastrado.
    console.warn("[subscribe] campo-isca preenchido: cadastro ignorado.");
    return res.status(400).json({ ok: false, erro: "falha_no_cadastro" });
  }

  const email = cleanEmail(body.email);
  if (email.length > 254 || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, erro: "email_invalido" });

  const nome = cleanName(body.nome);
  if (!isValidName(nome)) return res.status(400).json({ ok: false, erro: "nome_invalido" });

  try {
    const r = await subscribeFromSite({ email, nome });
    return res.status(200).json({ ok: true, pending: r.pending, nome: firstName(nome) });
  } catch (err) {
    console.error("Erro em /api/subscribe:", err.message);
    return res.status(500).json({ ok: false, erro: "falha_no_cadastro" });
  }
}
