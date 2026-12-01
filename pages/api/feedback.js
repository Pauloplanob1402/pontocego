// Enquete de 1 clique no fim do e-mail (Excelente / Boa / Pode melhorar). É GET porque é um link do e-mail.
import { createAdminClient } from "../../lib/supabase/adminClient";

const RATINGS = ["excelente", "boa", "pode_melhorar"];
const UUID = /^[0-9a-f-]{36}$/i;
const page = (msg, ok) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Ponto Cego</title></head>
<body style="margin:0;background:#F9F7F2;color:#141413;text-align:center;padding:64px 20px"><a href="/" style="font:900 34px Georgia,serif;color:#141413;text-decoration:none">Ponto Cego</a><h1 style="font:700 22px Georgia,serif;margin:28px 0 16px">${ok ? "✓" : "✕"} ${msg}</h1><a href="/" style="font:600 15px Helvetica,Arial,sans-serif;color:#B84A27">Voltar ao site</a></body></html>`;

export default async function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const { e, r, t } = req.query;
  if (!e || !RATINGS.includes(r)) return res.status(400).send(page("Link inválido.", false));
  if (t === "teste") return res.status(200).send(page("Este é o e-mail de teste: o voto não foi registrado.", true));
  if (!UUID.test(String(t || ""))) return res.status(400).send(page("Link inválido.", false));

  const admin = createAdminClient();
  const [{ data: sub }, { data: ed }] = await Promise.all([
    admin.from("subscribers").select("id").eq("token", t).maybeSingle(),
    admin.from("editions").select("id").eq("number", String(e)).maybeSingle(),
  ]);
  if (!sub || !ed) return res.status(200).send(page("Não encontramos a edição ou a inscrição, mas obrigado pelo retorno!", true));

  await admin.from("edition_feedback").upsert({ edition_id: ed.id, subscriber_id: sub.id, rating: r }, { onConflict: "edition_id,subscriber_id" });
  return res.status(200).send(page("Voto registrado. Obrigado pelo retorno!", true));
}
