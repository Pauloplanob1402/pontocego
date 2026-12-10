// "Já assino": a pessoa digita o e-mail e, se ele estiver ativo na lista, recebe um link de acesso. A resposta é
// SEMPRE a mesma (ok), para a rota não servir para descobrir quem é assinante. POST { email, next, pc_isca }
import { createAdminClient } from "../../lib/supabase/adminClient";
import { cleanEmail, EMAIL_RE } from "../../lib/subscribers";
import { sendAccessLinkEmail } from "../../lib/email/transactional";
import { caminhoSeguro } from "../../lib/leitor";
import { allow, clientIp } from "../../lib/throttle";
import { remetenteEmail } from "../../lib/site";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false }); }
  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (body.pc_isca) return res.status(400).json({ ok: false });

  const email = cleanEmail(body.email);
  if (email.length > 254 || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, erro: "email_invalido" });

  // Freio: por aparelho (IP) e por e-mail. Passou do limite: responde ok sem enviar (não revela nada).
  if (allow(`ip:${clientIp(req)}`, 6, 10 * 60 * 1000) && allow(`em:${email}`, 2, 10 * 60 * 1000)) {
    try {
      const { data: sub } = await createAdminClient().from("subscribers").select("email, nome, token, status").eq("email", email).maybeSingle();
      if (sub && sub.status === "active") await sendAccessLinkEmail({ email: sub.email, nome: sub.nome, token: sub.token, next: caminhoSeguro(body.next) });
    } catch (err) { console.error("Erro em /api/entrar-por-email:", err.message); }
  }
  return res.status(200).json({ ok: true, remetente: remetenteEmail() });
}
