// Agenda o envio. O cron diário (vercel.json) dispara na primeira passada depois do horário.
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { scheduleEdition } from "../../../lib/newsletter/dispatch";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  const { id, scheduledAt } = req.body || {};
  if (!id || !scheduledAt) return res.status(400).json({ error: "Informe a edição e o horário." });
  const iso = new Date(scheduledAt).toISOString();
  try {
    await scheduleEdition(id, iso);
    return res.status(200).json({ ok: true, scheduledAt: iso });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}
