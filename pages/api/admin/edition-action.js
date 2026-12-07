// Ações simples sobre uma edição: publish / unpublish (site), unschedule, delete.
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { missingFields } from "../../../lib/newsletter/edition";

/**
 * Depois de apagar a edição N, fecha o buraco: TODAS as seguintes descem um número (005 -> 004...), enviadas ou não.
 * Atenção: o número de uma edição já enviada está no link do e-mail (/edicoes/005) e nos votos. Renumerar faz o link
 * antigo apontar para outra edição. Foi escolha do dono: a numeração do painel sempre fica sem buracos.
 */
async function closeGap(admin, deletedNumber) {
  const n0 = parseInt(deletedNumber, 10);
  if (!Number.isFinite(n0)) return 0;
  const { data: rest } = await admin.from("editions").select("id, number").order("number", { ascending: true });
  const later = (rest || []).filter((r) => parseInt(r.number, 10) > n0);
  const width = String(deletedNumber).length;
  let moved = 0;
  for (const r of later) { // ordem crescente: o número de destino já está livre (unique em editions.number)
    const novo = String(parseInt(r.number, 10) - 1).padStart(width, "0");
    const { error } = await admin.from("editions").update({ number: novo }).eq("id", r.id);
    if (error) { console.error("Renumeração parou em", r.number, error.message); break; }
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
    const falta = missingFields(ed.content, { skipLinks: ed.status === "sent" });
    if (falta.length) return res.status(400).json({ error: "A edição está incompleta: " + falta.join("; ") + "." });
    await admin.from("editions").update({ published: true }).eq("id", id);
  } else if (action === "unpublish") {
    await admin.from("editions").update({ published: false }).eq("id", id);
  } else if (action === "unschedule") {
    if (ed.status !== "scheduled") return res.status(409).json({ error: "Esta edição não está agendada." });
    await admin.from("editions").update({ status: "draft", scheduled_at: null }).eq("id", id);
  } else if (action === "delete") {
    if (ed.status === "sending") return res.status(409).json({ error: "Esta edição está sendo enviada agora. Espere terminar para apagar." });
    const { error: delErr } = await admin.from("editions").delete().eq("id", id); // envios e votos dela saem junto (on delete cascade)
    if (delErr) return res.status(500).json({ error: "Não foi possível apagar: " + delErr.message });
    renumbered = await closeGap(admin, ed.number);
  } else {
    return res.status(400).json({ error: "Ação inválida." });
  }
  return res.status(200).json({ ok: true, renumbered, deletedNumber: action === "delete" ? ed.number : undefined });
}
