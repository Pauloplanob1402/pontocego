// Recebe o formulário de /indicar. O leitor é identificado pelo TOKEN secreto do link do e-mail
// (o mesmo usado na enquete), então ninguém consegue se passar por outro leitor.
//
// Proteções (isto manda e-mail para terceiros, então precisa de freio):
//  - quem indica precisa ser leitor ATIVO (token válido);
//  - cada e-mail convidado recebe o convite uma única vez (índice único na tabela);
//  - limite de indicações por leitor e por IP em 24 h;
//  - campo-isca (honeypot) contra robôs;
//  - NUNCA diz "Pronto!" sem ter enviado: se a pessoa já é leitora ou já foi convidada, a resposta diz isso
//    (a tentativa fica registrada e conta no limite diário, então não dá para varrer a lista de leitores).
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { EMAIL_RE, cleanEmail, cleanName } from "../../../lib/subscribers";
import { getLatestSentEdition, sendReferralInvite } from "../../../lib/referral/send";

const UUID = /^[0-9a-f-]{36}$/i;
const MAX_POR_LEITOR_24H = 5;
const MAX_POR_IP_24H = 10;
const STALE_PENDING_MS = 2 * 60 * 1000; // indicação "pending" há mais que isso = envio que morreu no meio
const primeiro = (n) => String(n || "").trim().split(/\s+/)[0] || "essa pessoa";

function clientIp(req) {
  return String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false, error: "Método não permitido." }); }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (body.pc_isca) { // honeypot: só robô deveria cair aqui. Nunca responde sucesso sem ter enviado.
    console.warn("[referral] campo-isca preenchido: nada enviado.");
    return res.status(400).json({ ok: false, error: "Nada foi enviado. Recarregue a página e tente de novo." });
  }

  const t = String(body.t || "");
  if (t === "teste") return res.status(400).json({ ok: false, error: "Este é o e-mail de teste: a indicação não foi enviada." });
  if (!UUID.test(t)) return res.status(403).json({ ok: false, error: "Link inválido. Use o botão que está no fim do e-mail da edição." });

  const anonymous = body.anonymous === true || body.anonymous === "true";
  const amigoNome = cleanName(body.friendNome);
  const amigoEmail = cleanEmail(body.friendEmail);
  if (!amigoNome) return res.status(400).json({ ok: false, error: "Digite o nome de quem você quer convidar." });
  if (amigoEmail.length > 254 || !EMAIL_RE.test(amigoEmail)) return res.status(400).json({ ok: false, error: "Confira o e-mail dessa pessoa." });

  const admin = createAdminClient();
  const ip = clientIp(req);
  const desde = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // 1) Quem indica: leitor ativo, identificado pelo token.
  const { data: leitor } = await admin.from("subscribers").select("id, email, nome, status").eq("token", t).maybeSingle();
  if (!leitor || leitor.status !== "active") {
    return res.status(403).json({ ok: false, error: "Só leitores ativos podem convidar alguém. Use o botão que está no fim do e-mail da edição." });
  }
  if (leitor.email.toLowerCase() === amigoEmail) return res.status(400).json({ ok: false, error: "Esse é o seu e-mail. Digite o de quem você quer convidar." });

  // 2) Como o amigo vai ver o nome de quem indicou. Se o leitor ainda não tem nome, pede agora e guarda.
  let nomeLeitor = (leitor.nome || "").trim();
  if (!nomeLeitor && !anonymous) {
    nomeLeitor = cleanName(body.nome) || "";
    if (!nomeLeitor) return res.status(400).json({ ok: false, error: "Diga o seu nome, para a pessoa saber quem lembrou dela (ou escolha enviar no mistério)." });
    await admin.from("subscribers").update({ nome: nomeLeitor }).eq("id", leitor.id).is("nome", null);
  }

  // 3) Limites de uso.
  const { count: porLeitor } = await admin.from("newsletter_referrals").select("id", { count: "exact", head: true }).eq("referrer_subscriber_id", leitor.id).gte("created_at", desde);
  if ((porLeitor || 0) >= MAX_POR_LEITOR_24H) return res.status(429).json({ ok: false, error: `Você já indicou ${MAX_POR_LEITOR_24H} pessoas hoje. Volte amanhã para indicar mais.` });
  if (ip) {
    const { count: porIp } = await admin.from("newsletter_referrals").select("id", { count: "exact", head: true }).eq("created_ip", ip).gte("created_at", desde);
    if ((porIp || 0) >= MAX_POR_IP_24H) return res.status(429).json({ ok: false, error: "Muitas indicações vindas desta conexão hoje. Tente de novo amanhã." });
  }

  // Registra a tentativa que NÃO vai gerar e-mail (já é leitor, já foi convidado). Entra no limite diário e aparece no admin.
  const registrarNaoEnviado = (motivo) => admin.from("newsletter_referrals").insert({
    referrer_subscriber_id: leitor.id, referrer_nome: nomeLeitor || null, referrer_email: leitor.email,
    friend_nome: amigoNome, friend_email: amigoEmail, status: "failed", error_message: `Não enviado: ${motivo}`, created_ip: ip || null,
  });

  // 4) A pessoa já é leitora (ou já saiu, ou deu erro)? Não mandamos nada e DIZEMOS isso, em vez de fingir sucesso.
  //    Quem só começou a se inscrever e não confirmou ("pending") pode receber o convite.
  const { data: jaExiste } = await admin.from("subscribers").select("id, status").eq("email", amigoEmail).maybeSingle();
  if (jaExiste && jaExiste.status !== "pending") {
    await registrarNaoEnviado(`${amigoEmail} já está no cadastro (status ${jaExiste.status})`);
    return res.status(409).json({ ok: false, error: `Nada foi enviado: ${primeiro(amigoNome)} já faz parte da lista do Ponto Cego (ou já passou por ela). Tente com outra pessoa.` });
  }

  // 5) Qual edição vai no convite.
  const edition = await getLatestSentEdition(admin);
  if (!edition) return res.status(503).json({ ok: false, error: "Ainda não temos uma edição pronta para enviar neste convite. Tente mais tarde." });

  // 6) Registra ANTES de enviar. O índice único barra a mesma pessoa convidada duas vezes.
  const registrar = () => admin.from("newsletter_referrals").insert({
    referrer_subscriber_id: leitor.id, referrer_nome: nomeLeitor || null, referrer_email: leitor.email,
    friend_nome: amigoNome, friend_email: amigoEmail, edition_id: edition.id, status: "pending", created_ip: ip || null,
  }).select("id").single();
  let { data: ref, error: insErr } = await registrar();

  if (insErr && insErr.code === "23505") {
    const { data: antigo } = await admin.from("newsletter_referrals").select("id, status, created_at, opted_out_at").ilike("friend_email", amigoEmail).neq("status", "failed").maybeSingle();
    // Linha "pending" velha = envio anterior que travou antes de terminar. Libera e tenta de novo.
    if (antigo && antigo.status === "pending" && Date.now() - new Date(antigo.created_at).getTime() > STALE_PENDING_MS) {
      await admin.from("newsletter_referrals").update({ status: "failed", error_message: "Envio anterior não terminou (liberado para nova tentativa)." }).eq("id", antigo.id);
      ({ data: ref, error: insErr } = await registrar());
    } else if (antigo && antigo.status === "pending") {
      return res.status(409).json({ ok: false, error: "O convite para essa pessoa ainda está sendo enviado. Aguarde um minuto." });
    } else {
      await registrarNaoEnviado(`${amigoEmail} já tinha recebido um convite antes`);
      return res.status(409).json({ ok: false, error: `Nada foi enviado: ${primeiro(amigoNome)} já recebeu um convite antes. Cada pessoa recebe um só.` });
    }
  }
  if (insErr || !ref) {
    console.error("[referral] erro ao gravar:", insErr?.code, insErr?.message);
    return res.status(500).json({ ok: false, error: "Não foi possível registrar agora. Tente de novo em instantes." });
  }

  // 7) Envia. Qualquer recusa do provedor vira erro de verdade para a tela, com o motivo no log e no admin.
  try {
    await sendReferralInvite({ edition, friendNome: amigoNome, friendEmail: amigoEmail, referrerNome: nomeLeitor, anonymous, referralId: ref.id });
    await admin.from("newsletter_referrals").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", ref.id);
  } catch (err) {
    console.error("[referral] falha no envio:", err.message);
    await admin.from("newsletter_referrals").update({ status: "failed", error_message: String(err.message).slice(0, 500) }).eq("id", ref.id);
    return res.status(502).json({ ok: false, error: "Não conseguimos enviar o e-mail agora. O motivo ficou registrado no painel (Admin > Indicações). Tente de novo em instantes." });
  }

  const quem = anonymous ? "sem o seu nome" : "com o seu nome";
  return res.status(200).json({ ok: true, message: `Pronto! O convite para ${primeiro(amigoNome)} foi enviado, ${quem}.` });
}
