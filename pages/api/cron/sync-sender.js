// Rotina diária (vercel.json -> crons): a Sender só tem webhook em plano pago, então aqui lemos o grupo
// e passamos para o Supabase quem cancelou pelo rodapé do e-mail ou deu erro/spam.
// Roda 1h antes do envio das edições agendadas. Exige "Authorization: Bearer $CRON_SECRET".
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { findBlocked } from "../../../lib/email/provider";
import { applyBlocked } from "../../../lib/newsletter/dispatch";

export default async function handler(req, res) {
  const expected = process.env.CRON_SECRET;
  if (!expected) return res.status(500).json({ error: "CRON_SECRET não configurado." });
  if ((req.headers.authorization || "") !== `Bearer ${expected}`) return res.status(401).json({ error: "Não autorizado." });
  try {
    const blocked = await findBlocked();
    const updated = await applyBlocked(createAdminClient(), blocked);
    return res.status(200).json({ found: blocked.length, updated });
  } catch (err) {
    console.error("sync-sender:", err.message);
    return res.status(500).json({ error: err.message });
  }
}
