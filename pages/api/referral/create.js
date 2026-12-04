// Recebe o formulário de /indicar. O leitor é identificado pelo TOKEN secreto do link do e-mail
// (o mesmo usado na enquete), então ninguém consegue se passar por outro leitor.
//
// Proteções (isto manda e-mail para terceiros, então precisa de freio):
//  - quem indica precisa ser leitor ATIVO (token válido);
//  - cada e-mail de amigo recebe a cortesia uma única vez (índice único na tabela);
//  - limite de indicações por leitor e por IP em 24 h;
//  - campo-isca (honeypot) contra robôs;
//  - resposta igual quando o amigo já é leitor ou já foi indicado, para não revelar quem assina.
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { EMAIL_RE, cleanEmail, cleanName } from "../../../lib/subscribers";
import { getLatestSentEdition, sendReferralCourtesy } from "../../../lib/referral/send";

const UUID = /^[0-9a-f-]{36}$/i;
const MAX_POR_LEITOR_24H = 5;
const MAX_POR_IP_24H = 10;
const OK_MESSAGE = "Pronto! Se essa pessoa ainda não for leitora, ela vai receber a edição de cortesia com o seu nome.";

function clientIp(req) {
  return String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false, error: "Método não permitido." }); }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (body.website) return res.status(200).json({ ok: true, message: OK_MESSAGE }); // honeypot: finge sucesso

  const t = String(body.t || "");
  if (t === "teste") return res.status(400).json({ ok: false, error: "Este é o e-mail de teste: a indicação não foi enviada." });
  if (!UUID.test(t)) return res.status(403).json({ ok: false, error: "Link inválido. Use o botão que está no fim do e-mail da edição." });

  const amigoNome = cleanName(body.friendNome);
  const amigoEmail = cleanEmail(body.friendEmail);
  if (!amigoNome) return res.status(400).json({ ok: false, error: "Digite o nome de quem você quer indicar." });
  if (amigoEmail.length > 254 || !EMAIL_RE.test(amigoEmail)) return res.status(400).json({ ok: false, error: "Confira o e-mail do seu amigo." });

  const admin = createAdminClient();
  const ip = clientIp(req);
  const desde = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // 1) Quem indica: leitor ativo, identificado pelo token.
  const { data: leitor } = await admin.from("subscribers").select("id, email, nome, status").eq("token", t).maybeSingle();
  if (!leitor || leitor.status !== "active") {
    return res.status(403).json({ ok: false, error: "Só leitores ativos podem mandar cortesias. Use o botão do e-mail da edição." });
  }
  if (leitor.email.toLowerCase() === amigoEmail) return res.status(400).json({ ok: false, error: "Esse é o seu e-mail. Digite o de quem você quer indicar." });

  // 2) Como o amigo vai ver o nome de quem indicou. Se o leitor ainda não tem nome, pede agora e guarda.
  let nomeLeitor = (leitor.nome || "").trim();
  if (!nomeLeitor) {
    nomeLeitor = cleanName(body.nome) || "";
    if (!nomeLeitor) return res.status(400).json({ ok: false, error: "Diga o seu nome, para o seu amigo saber quem lembrou dele." });
    await admin.from("subscribers").update({ nome: nomeLeitor }).eq("id", leitor.id).is("nome", null);
  }

  // 3) Limites de uso.
  const { count: porLeitor } = await admin.from("newsletter_referrals").select("id", { count: "exact", head: true }).eq("referrer_subscriber_id", leitor.id).gte("created_at", desde);
  if ((porLeitor || 0) >= MAX_POR_LEITOR_24H) return res.status(429).json({ ok: false, error: `Você já indicou ${MAX_POR_LEITOR_24H} pessoas hoje. Volte amanhã para indicar mais.` });
  if (ip) {
    const { count: porIp } = await admin.from("newsletter_referrals").select("id", { count: "exact", head: true }).eq("created_ip", ip).gte("created_at", desde);
    if ((porIp || 0) >= MAX_POR_IP_24H) return res.status(429).json({ ok: false, error: "Muitas indicações vindas desta conexão hoje. Tente de novo amanhã." });
  }

  // 4) O amigo já é leitor (ou já saiu, ou deu erro)? Não manda nada, mas responde igual. Quem só começou
  //    a se inscrever e não confirmou ("pending") pode receber a cortesia.
  const { data: jaExiste } = await admin.from("subscribers").select("id, status").eq("email", amigoEmail).maybeSingle();
  if (jaExiste && jaExiste.status !== "pending") return res.status(200).json({ ok: true, message: OK_MESSAGE });

  // 5) Qual edição vai de cortesia.
  const edition = await getLatestSentEdition(admin);
  if (!edition) return res.status(503).json({ ok: false, error: "Ainda não temos uma edição pronta para mandar de cortesia. Tente mais tarde." });

  // 6) Registra ANTES de enviar. O índice único barra o mesmo amigo indicado duas vezes.
  const { data: ref, error: insErr } = await admin.from("newsletter_referrals").insert({
    referrer_subscriber_id: leitor.id, referrer_nome: nomeLeitor, referrer_email: leitor.email,
    friend_nome: amigoNome, friend_email: amigoEmail, edition_id: edition.id, status: "pending", created_ip: ip || null,
  }).select("id").single();
  if (insErr) {
    if (insErr.code === "23505") return res.status(200).json({ ok: true, message: OK_MESSAGE }); // já recebeu antes
    console.error("[referral] erro ao gravar:", insErr.message);
    return res.status(500).json({ ok: false, error: "Não foi possível registrar agora. Tente de novo em instantes." });
  }

  // 7) Envia.
  try {
    await sendReferralCourtesy({ edition, friendNome: amigoNome, friendEmail: amigoEmail, referrerNome: nomeLeitor });
    await admin.from("newsletter_referrals").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", ref.id);
  } catch (err) {
    console.error("[referral] falha no envio:", err.message);
    await admin.from("newsletter_referrals").update({ status: "failed", error_message: String(err.message).slice(0, 500) }).eq("id", ref.id);
    return res.status(502).json({ ok: false, error: "Não conseguimos enviar o e-mail agora. Tente de novo em instantes." });
  }

  return res.status(200).json({ ok: true, message: OK_MESSAGE });
}
