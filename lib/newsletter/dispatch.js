// Envio das edições pelo provedor de e-mail. Usado por /api/admin/edition-send e pelo cron.
// Fluxo: marca "sending" -> sincroniza a lista do provedor com os assinantes ativos -> cria e dispara
// a campanha -> grava o id da campanha NA HORA (para o cron nunca reenviar) -> registra o resultado.
import { createAdminClient } from "../supabase/adminClient";
import { providerName, getProvider, findBlocked } from "../email/provider";
import { buildEditionEmailHtml } from "./emailTemplate";
import { missingFields } from "./edition";

export async function getActiveSubscribers(admin) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from("subscribers").select("id, email, nome, token").eq("status", "active").order("created_at", { ascending: true }).order("id", { ascending: true }).range(from, from + 999);
    if (error) throw new Error("Erro ao buscar assinantes: " + error.message);
    all.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return all;
}

/** Espelha no Supabase quem cancelou/deu erro na Sender. Devolve quantos foram atualizados. */
export async function applyBlocked(admin, blocked) {
  let n = 0;
  for (const b of blocked || []) {
    const patch = { status: b.status };
    if (b.status === "unsubscribed") patch.unsubscribed_at = new Date().toISOString();
    const { error } = await admin.from("subscribers").update(patch).eq("email", b.email).eq("status", "active");
    if (error) console.error("applyBlocked:", error.message); else n++;
  }
  return n;
}

/** Divide a lista conforme o provedor. No modo "both": a Sender fica com os leitores mais antigos até o limite dela e o resto vai para o Brevo. */
export function planParts(mode, subscribers) {
  if (mode !== "both") return [{ name: mode, subs: subscribers }];
  const senderMax = Number(process.env.SENDER_DAILY_LIMIT) || 450; // 15.000/mês ≈ 500/dia, com folga
  const brevoMax = Number(process.env.BREVO_DAILY_LIMIT) || 280; // 300/dia, com folga
  if (subscribers.length > senderMax + brevoMax) {
    throw new Error(`A lista tem ${subscribers.length} leitores e a soma dos limites diários é ${senderMax + brevoMax}. Nada foi enviado. Aumente o plano de um dos provedores (ou os limites SENDER_DAILY_LIMIT / BREVO_DAILY_LIMIT, se já tiver plano pago).`);
  }
  return [
    { name: "sender", subs: subscribers.slice(0, senderMax) },
    { name: "brevo", subs: subscribers.slice(senderMax) },
  ].filter((p) => p.subs.length);
}

const formatIds = (done) => (done.length === 1 ? done[0].id : done.map((d) => `${d.name}=${d.id}`).join(","));
/** "partial:sender=ID,brevo=ID" -> [{name,id}] (vazio se não for parcial). */
export function parsePartial(campaignId) {
  if (!String(campaignId || "").startsWith("partial:")) return [];
  return String(campaignId).slice(8).split(",").map((x) => { const [name, id] = x.split("="); return { name, id }; }).filter((x) => x.name && x.id);
}

export async function dispatchEditionNow(editionId) {
  const admin = createAdminClient();
  const { data: edition, error } = await admin.from("editions").select("*").eq("id", editionId).single();
  if (error || !edition) throw new Error("Edição não encontrada.");

  const faltando = missingFields(edition.content, { skipLinks: edition.status === "sent" });
  if (faltando.length) {
    await admin.from("editions").update({ status: "failed" }).eq("id", editionId);
    throw new Error("A edição está incompleta: " + faltando.join("; ") + ".");
  }

  // Envio que parou no meio no modo "both" (ex.: Sender caiu depois de o Brevo ter enviado): não repete a parte que já saiu.
  const alreadyDone = parsePartial(edition.campaign_id);
  await admin.from("editions").update({ status: "sending", sending_started_at: new Date().toISOString(), campaign_id: null }).eq("id", editionId);

  let campaign = null;
  let sendError = null;
  let recipientCount = 0;
  try {
    let subscribers = await getActiveSubscribers(admin);
    if (!subscribers.length) throw new Error("Nenhum assinante ativo para enviar.");

    const mode = providerName();
    // Quem cancelou na Sender (que só tem webhook em plano pago) sai antes de montar as listas.
    if (mode !== "sender") {
      try {
        const blocked = await findBlocked();
        if (blocked.length) {
          await applyBlocked(admin, blocked);
          const out = new Set(blocked.map((b) => b.email));
          subscribers = subscribers.filter((s) => !out.has(s.email.trim().toLowerCase()));
        }
      } catch (err) { console.error("findBlocked falhou:", err.message); }
    }

    const parts = planParts(mode, subscribers);
    const done = [...alreadyDone];
    for (const part of parts) {
      if (alreadyDone.some((d) => d.name === part.name)) { recipientCount += part.subs.length; continue; }
      const mod = getProvider(part.name);
      const sync = await mod.syncSubscribers(part.subs);
      const blocked = sync.blocked || [];
      await applyBlocked(admin, blocked); // quem cancelou pelo rodapé (ou deu erro) sai do Supabase também
      const sendable = part.subs.length - blocked.length;
      if (sendable <= 0) continue;
      const res = await mod.sendCampaignNow({ subject: edition.subject, htmlContent: buildEditionEmailHtml(edition, { provider: part.name }) });
      recipientCount += sendable;
      done.push({ name: part.name, id: res?.id ? String(res.id) : "sent" });
      // Grava o id logo após o provedor aceitar: se a função estourar o tempo depois daqui, o cron sabe que já saiu.
      const more = parts.some((p) => !done.some((d) => d.name === p.name));
      await admin.from("editions").update({ campaign_id: more ? "partial:" + done.map((d) => `${d.name}=${d.id}`).join(",") : formatIds(done) }).eq("id", editionId);
    }
    if (!done.length) throw new Error("Nenhum assinante ativo para enviar.");
    campaign = { id: formatIds(done) };
  } catch (err) {
    sendError = err;
  }

  const nowIso = new Date().toISOString();
  await admin.from("edition_sends").insert({
    edition_id: editionId,
    status: sendError ? "failed" : "sent",
    recipient_count: recipientCount,
    campaign_id: campaign?.id ? String(campaign.id) : null,
    error_message: sendError ? sendError.message : null,
  });
  await admin.from("editions").update(
    sendError ? { status: "failed" } : { status: "sent", sent_at: nowIso, published: true } // o e-mail tem o link "Ler no site": publica junto
  ).eq("id", editionId);

  if (sendError) throw sendError;
  return { recipientCount };
}

export async function scheduleEdition(editionId, scheduledAtIso) {
  const admin = createAdminClient();
  const { data: edition } = await admin.from("editions").select("id, content").eq("id", editionId).single();
  if (!edition) throw new Error("Edição não encontrada.");
  const faltando = missingFields(edition.content);
  if (faltando.length) throw new Error("A edição está incompleta: " + faltando.join("; ") + ".");
  if (!scheduledAtIso || new Date(scheduledAtIso).getTime() <= Date.now()) throw new Error("A data/hora de agendamento precisa estar no futuro.");
  await admin.from("editions").update({ status: "scheduled", scheduled_at: scheduledAtIso }).eq("id", editionId);
}
