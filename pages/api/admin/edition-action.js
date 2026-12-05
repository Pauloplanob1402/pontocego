// Ações simples sobre uma edição: publish / unpublish (site), unschedule, delete.
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { missingFields } from "../../../lib/newsletter/edition";

/**
 * Depois de apagar a edição N, fecha o buraco: as seguintes descem um número (005 -> 004...).
 * Só mexe em edição que ainda NÃO foi enviada: a que já saiu por e-mail tem o número gravado no link e no assunto,
 * então renumerar quebraria o link. Se houver uma enviada depois do buraco, para sem mexer em nada.
 */
async function closeGap(admin, deletedNumber) {
  const n0 = parseInt(deletedNumber, 10);
  if (!Number.isFinite(n0)) return 0;
  const { data: rest } = await admin.from("editions").select("id, number, status").order("number", { ascending: true });
  const later = (rest || []).filter((r) => parseInt(r.number, 10) > n0);
  if (!later.length || later.some((r) => r.status === "sent" || r.status === "sending")) return 0;
  const width = String(deletedNumber).length;
  let moved = 0;
  for (const r of later) { // ordem crescente: o número de destino já está livre
    const novo = String(parseInt(r.number, 10) - 1).padStart(width, "0");
    const { error } = await admin.from("editions").update({ number: novo }).eq("id", r.id);
    if (error) break;
    moved++;
  }
  return moved;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const { id, action } = req.body || {};
  let renumbered = 0;
  const admin = createAdminClient();
  const { data: ed } = await admin.from("editions").select("id, number, status, content, published").eq("id", id || "").maybeSingle();
  if (!ed) return res.status(404).json({ error: "Edição não encontrada." });

  if (action === "publish") {
    const falta = missingFields(ed.content);
    if (falta.length) return res.status(400).json({ error: "A edição está incompleta: " + falta.join("; ") + "." });
    await admin.from("editions").update({ published: true }).eq("id", id);
  } else if (action === "unpublish") {
    await admin.from("editions").update({ published: false }).eq("id", id);
  } else if (action === "unschedule") {
    if (ed.status !== "scheduled") return res.status(409).json({ error: "Esta edição não está agendada." });
    await admin.from("editions").update({ status: "draft", scheduled_at: null }).eq("id", id);
  } else if (action === "delete") {
    if (ed.status === "sent" || ed.status === "sending") return res.status(409).json({ error: "Edição já enviada não pode ser apagada. Use \"Tirar do site\"." });
    await admin.from("editions").delete().eq("id", id);
    renumbered = await closeGap(admin, ed.number);
  } else {
    return res.status(400).json({ error: "Ação inválida." });
  }
  return res.status(200).json({ ok: true, renumbered });
}
