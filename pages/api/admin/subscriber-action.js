// Ações do admin sobre leitores: add (manual), rename (corrigir nome), exclude (cancelar), activate (reativar), delete (apagar de vez, LGPD).
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { requireAdminApi } from "../../../lib/supabase/requireAdminApi";
import { EMAIL_RE, cleanEmail, cleanName, isValidName, pushToProvider, pullFromProvider } from "../../../lib/subscribers";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const { action, id } = req.body || {};
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  if (action === "add") {
    const email = cleanEmail(req.body.email);
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "E-mail inválido." });
    const { data: ex } = await admin.from("subscribers").select("id").eq("email", email).maybeSingle();
    const nome = cleanName(req.body.nome);
    if (!isValidName(nome)) return res.status(400).json({ error: "Informe o nome do leitor (só letras, mínimo 2)." });
    const patch = { status: "active", nome, source: "admin", consent_at: nowIso, confirmed_at: nowIso, unsubscribed_at: null };
    const q = ex ? admin.from("subscribers").update(patch).eq("id", ex.id) : admin.from("subscribers").insert({ email, ...patch });
    const { data, error } = await q.select("*").single();
    if (error) return res.status(500).json({ error: error.message });
    await pushToProvider(data);
    return res.status(200).json({ ok: true });
  }

  const { data: sub } = await admin.from("subscribers").select("*").eq("id", id || "").maybeSingle();
  if (!sub) return res.status(404).json({ error: "Leitor não encontrado." });

  if (action === "rename") {
    const nome = cleanName(req.body.nome);
    if (!isValidName(nome)) return res.status(400).json({ error: "Nome inválido: use só letras, mínimo 2." });
    const { data, error } = await admin.from("subscribers").update({ nome }).eq("id", id).select("*").single();
    if (error) return res.status(500).json({ error: error.message });
    if (data.status === "active") await pushToProvider(data); // a Sender/Brevo passam a chamar pelo nome novo
  } else if (action === "exclude") {
    await admin.from("subscribers").update({ status: "unsubscribed", unsubscribed_at: nowIso }).eq("id", id);
    await pullFromProvider(sub.email);
  } else if (action === "activate") {
    if (sub.status === "bounced") return res.status(409).json({ error: "Este e-mail deu erro ou marcou spam. Não é seguro reativar." });
    const { data } = await admin.from("subscribers").update({ status: "active", confirmed_at: sub.confirmed_at || nowIso, unsubscribed_at: null }).eq("id", id).select("*").single();
    await pushToProvider(data);
  } else if (action === "delete") {
    await pullFromProvider(sub.email);
    await admin.from("subscribers").delete().eq("id", id);
  } else {
    return res.status(400).json({ error: "Ação inválida." });
  }
  return res.status(200).json({ ok: true });
}
