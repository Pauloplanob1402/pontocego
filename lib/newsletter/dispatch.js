// Envio das edições pelo Brevo. Usado por /api/admin/edition-send e pelo cron.
// Fluxo: marca "sending" -> sincroniza a lista do Brevo com os assinantes ativos -> cria e dispara
// a campanha -> grava o id da campanha NA HORA (para o cron nunca reenviar) -> registra o resultado.
import { createAdminClient } from "../supabase/adminClient";
import { syncSubscribers, sendCampaignNow } from "../email/brevo";
import { buildEditionEmailHtml } from "./emailTemplate";
import { missingFields } from "./edition";

export async function getActiveSubscribers(admin) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from("subscribers").select("id, email, nome, token").eq("status", "active").range(from, from + 999);
    if (error) throw new Error("Erro ao buscar assinantes: " + error.message);
    all.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return all;
}

export async function dispatchEditionNow(editionId) {
  const admin = createAdminClient();
  const { data: edition, error } = await admin.from("editions").select("*").eq("id", editionId).single();
  if (error || !edition) throw new Error("Edição não encontrada.");

  const faltando = missingFields(edition.content);
  if (faltando.length) {
    await admin.from("editions").update({ status: "failed" }).eq("id", editionId);
    throw new Error("A edição está incompleta: " + faltando.join("; ") + ".");
  }

  await admin.from("editions").update({ status: "sending", sending_started_at: new Date().toISOString(), campaign_id: null }).eq("id", editionId);

  let campaign = null;
  let sendError = null;
  let recipientCount = 0;
  try {
    const subscribers = await getActiveSubscribers(admin);
    recipientCount = subscribers.length;
    if (!subscribers.length) throw new Error("Nenhum assinante ativo para enviar.");

    await syncSubscribers(subscribers);
    campaign = await sendCampaignNow({ subject: edition.subject, htmlContent: buildEditionEmailHtml(edition) });
    // Grava o id logo após o Brevo aceitar: se a função estourar o tempo depois daqui, o cron sabe que já saiu.
    await admin.from("editions").update({ campaign_id: campaign?.id ? String(campaign.id) : "sent" }).eq("id", editionId);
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
