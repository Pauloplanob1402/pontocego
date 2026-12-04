// "Não quero receber mais": link no rodapé do convite enviado por indicação (/descadastrar?r=<id>).
// O POST também atende o One-Click do Gmail (List-Unsubscribe-Post), que envia para a própria URL do cabeçalho.
// GET mostra um botão de confirmação (leitores automáticos de e-mail não podem cancelar sem querer); POST grava.
// O id da indicação (uuid) é o token. A indicação continua registrada (o índice único segue barrando novos
// convites para este e-mail) e fica marcada como "pediu para não receber mais".
import { createAdminClient } from "../../../lib/supabase/adminClient";

const UUID = /^[0-9a-f-]{36}$/i;
const page = (inner) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Ponto Cego</title></head>
<body style="margin:0;background:#F9F7F2;color:#141413;font-family:Georgia,serif;text-align:center;padding:64px 20px"><a href="/" style="font:900 34px Georgia,serif;color:#141413;text-decoration:none">Ponto Cego</a><div style="max-width:460px;margin:28px auto;font:16px/1.7 Helvetica,Arial,sans-serif">${inner}</div></body></html>`;

export default async function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  const r = String((req.method === "POST" ? req.body?.r || req.query.r : req.query.r) || "");
  if (!UUID.test(r)) return res.status(400).send(page("<h1>Link inválido</h1>"));

  if (req.method !== "POST") {
    return res.status(200).send(page(`<h1 style="font:700 24px Georgia,serif">Não quer receber mais nada?</h1><p>Sem problema. Confirme e a gente não manda mais nenhum convite para este e-mail.</p><form method="post" action="/descadastrar?r=${r}"><input type="hidden" name="r" value="${r}"><button style="background:#B84A27;color:#fff;border:0;padding:13px 26px;font:700 15px Helvetica,Arial,sans-serif;border-radius:2px;cursor:pointer">Sim, não quero receber mais</button></form>`));
  }

  const { data, error } = await createAdminClient().from("newsletter_referrals")
    .update({ opted_out_at: new Date().toISOString() }).eq("id", r).is("opted_out_at", null).select("id").maybeSingle();
  if (error) {
    console.error("[referral/optout] erro:", error.message);
    return res.status(500).send(page("<h1>Não consegui registrar agora</h1><p>Tente de novo em instantes ou escreva para oi@ptcego.com.br.</p>"));
  }
  return res.status(200).send(page(`<h1 style="font:700 24px Georgia,serif">Pronto.</h1><p>Seu e-mail não vai receber mais nada da Ponto Cego. Obrigado pela visita!</p><p><a href="/" style="color:#B84A27">Ir para o site</a></p>`));
}
