// Webhook do Brevo: quando alguém cancela pelo rodapé da campanha (ou o e-mail dá erro/spam),
// o Brevo avisa aqui e o Supabase acompanha. Cadastre no Brevo (veja README) a URL:
//   https://www.ptcego.com.br/api/brevo/webhook?secret=SEU_BREVO_WEBHOOK_SECRET
// Eventos: unsubscribe, hard bounce, spam (reclamação), blocked/invalid.
import { createAdminClient } from "../../../lib/supabase/adminClient";
import crypto from "crypto";

function sameSecret(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  if (!sameSecret(req.query.secret, process.env.BREVO_WEBHOOK_SECRET)) return res.status(401).json({ ok: false });

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const event = String(body.event || "").toLowerCase();
  const email = String(body.email || "").trim().toLowerCase();
  if (!email || !event) return res.status(200).json({ ok: true, ignored: true });

  let status = null;
  if (event.includes("unsub")) status = "unsubscribed";
  else if (event.includes("hard") || event.includes("spam") || event.includes("complaint") || event.includes("invalid") || event.includes("blocked")) status = "bounced";
  if (!status) return res.status(200).json({ ok: true, ignored: true });

  const patch = { status };
  if (status === "unsubscribed") patch.unsubscribed_at = new Date().toISOString();
  const { error } = await createAdminClient().from("subscribers").update(patch).eq("email", email);
  if (error) { console.error("Webhook Brevo:", error.message); return res.status(500).json({ ok: false }); }
  return res.status(200).json({ ok: true });
}
