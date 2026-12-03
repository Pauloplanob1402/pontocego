// Quando alguém que recebeu uma cortesia confirma a inscrição, marcamos a indicação como convertida
// e agradecemos a quem indicou (Joe Girard: o agradecimento pessoal faz o leitor indicar de novo).
import { sendTransactionalEmail } from "../email/provider";
import { site } from "../site";

const appUrl = () => (process.env.APP_URL || site.url).replace(/\/$/, "");
const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function markReferralConverted(admin, friendEmail) {
  const email = String(friendEmail || "").trim().toLowerCase();
  if (!email) return;

  const { data: refs } = await admin.from("newsletter_referrals")
    .select("id, referrer_nome, referrer_email, friend_nome").ilike("friend_email", email).eq("status", "sent");

  for (const ref of refs || []) {
    // O filtro por status evita agradecer duas vezes se o evento chegar repetido.
    const { data: updated } = await admin.from("newsletter_referrals")
      .update({ status: "converted", converted_at: new Date().toISOString() })
      .eq("id", ref.id).eq("status", "sent").select("id");
    if (!updated || !updated.length) continue;

    const quem = (ref.referrer_nome || "").trim().split(/\s+/)[0] || "leitor";
    const amigo = (ref.friend_nome || "").trim().split(/\s+/)[0] || "Seu amigo";
    const p = (t) => `<p style="font:16px/1.7 Helvetica,Arial,sans-serif;margin:0 0 12px;color:#141413">${t}</p>`;
    try {
      await sendTransactionalEmail({
        toEmail: ref.referrer_email,
        toName: ref.referrer_nome || undefined,
        subject: `${quem}, ${amigo} acabou de entrar por sua causa`,
        htmlContent: `<div style="background:#F9F7F2;padding:24px 12px"><div style="max-width:520px;margin:0 auto">
          <div style="font:900 30px Georgia,serif;color:#141413;border-bottom:3px double #141413;padding-bottom:12px;margin-bottom:22px">${esc(site.nome)}</div>
          ${p(`Olá, ${esc(quem)}.`)}
          ${p(`<b>${esc(amigo)}</b> leu a edição de cortesia que você indicou e acabou de entrar para a lista do ${esc(site.nome)}.`)}
          ${p("Isso aconteceu porque você lembrou da pessoa certa. Obrigado de verdade.")}
          ${p(`Lembrou de mais alguém? Está no fim de toda edição, o botão <b>Mandar uma cortesia</b>.`)}
        </div></div>`,
        textContent: `Olá, ${quem}.\n\n${amigo} leu a edição de cortesia que você indicou e acabou de entrar para a lista do ${site.nome}.\n\nIsso aconteceu porque você lembrou da pessoa certa. Obrigado de verdade.`,
      });
    } catch (err) {
      console.error("Falha ao agradecer quem indicou:", err.message);
    }
  }
}
