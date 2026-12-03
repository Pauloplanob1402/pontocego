// Rotina diária (vercel.json -> crons): dispara as edições agendadas cujo horário já chegou.
// A Vercel envia "Authorization: Bearer $CRON_SECRET". Sem CRON_SECRET configurado, o cron fica bloqueado.
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { dispatchEditionNow } from "../../../lib/newsletter/dispatch";

export const config = { maxDuration: 60 };
const STUCK_AFTER_MINUTES = 15;

export default async function handler(req, res) {
  const expected = process.env.CRON_SECRET;
  if (!expected) return res.status(500).json({ error: "CRON_SECRET não configurado." });
  if ((req.headers.authorization || "") !== `Bearer ${expected}`) return res.status(401).json({ error: "Não autorizado." });

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  let recovered = [];
  try { recovered = await recoverStuck(admin); } catch (err) { console.error("Falha ao recuperar edições travadas:", err.message); }

  const { data: due, error } = await admin.from("editions").select("id, number").eq("status", "scheduled").lte("scheduled_at", nowIso);
  if (error) return res.status(500).json({ error: "Erro ao buscar edições agendadas: " + error.message });

  const results = [];
  for (const ed of due || []) {
    // Trava: só quem conseguir mudar scheduled -> sending envia (evita envio em dobro).
    const { data: locked } = await admin.from("editions").update({ status: "sending" }).eq("id", ed.id).eq("status", "scheduled").select("id");
    if (!locked || !locked.length) { results.push({ number: ed.number, skipped: true }); continue; }
    try {
      const r = await dispatchEditionNow(ed.id);
      results.push({ number: ed.number, sent: true, recipientCount: r.recipientCount });
    } catch (err) {
      results.push({ number: ed.number, sent: false, error: err.message });
    }
  }
  return res.status(200).json({ processed: results.length, recovered, results });
}

/**
 * Edição presa em "sending" há mais de 15 min (a função morreu no meio):
 *  - sem campaign_id gravado -> nada saiu: volta para "scheduled";
 *  - com campaign_id         -> já saiu: marca "sent" (NUNCA reenvia, senão sai em dobro);
 *  - campaign_id "partial:"  -> (modo both) só um provedor enviou: marca "failed" para o admin reenviar; o reenvio pula a parte que já saiu.
 */
async function recoverStuck(admin) {
  const cutoff = new Date(Date.now() - STUCK_AFTER_MINUTES * 60 * 1000).toISOString();
  const { data: stuck, error } = await admin.from("editions").select("id, number, campaign_id")
    .eq("status", "sending")
    .or(`sending_started_at.lt.${cutoff},and(sending_started_at.is.null,updated_at.lt.${cutoff})`);
  if (error) throw new Error(error.message);
  const out = [];
  for (const ed of stuck || []) {
    const partial = String(ed.campaign_id || "").startsWith("partial:");
    const patch = partial ? { status: "failed" } : ed.campaign_id ? { status: "sent", sent_at: new Date().toISOString(), published: true } : { status: "scheduled", sending_started_at: null };
    const { data: changed } = await admin.from("editions").update(patch).eq("id", ed.id).eq("status", "sending").select("id");
    if (changed && changed.length) out.push({ number: ed.number, movedTo: patch.status });
  }
  return out;
}
