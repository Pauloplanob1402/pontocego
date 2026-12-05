// Descadastro pelo link do site: /descadastrar?t=<token do leitor> (reescrito para cá em next.config.js).
// GET mostra um botão de confirmação (assim leitores automáticos de e-mail não descadastram sem querer);
// POST executa. O POST também atende o "One-Click" do Gmail (RFC 8058): ele envia `List-Unsubscribe=One-Click`
// para a própria URL do cabeçalho List-Unsubscribe, com o token na query. Aceita `t` ou `token`.
// (Convidados por indicação usam /descadastrar?r=<id>, que next.config.js entrega a /api/referral/optout.)
import { createAdminClient } from "../../lib/supabase/adminClient";
import { pullFromProvider } from "../../lib/subscribers";

const UUID = /^[0-9a-f-]{36}$/i;
const page = (inner) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Ponto Cego</title></head>
<body style="margin:0;background:#F9F7F2;color:#141413;font-family:Georgia,serif;text-align:center;padding:64px 20px"><a href="/" style="font:900 34px Georgia,serif;color:#141413;text-decoration:none">Ponto Cego</a><div style="max-width:460px;margin:28px auto;font:16px/1.7 Helvetica,Arial,sans-serif">${inner}</div></body></html>`;

export default async function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const t = String((req.method === "POST" ? req.body?.t || req.query.t || req.query.token : req.query.t || req.query.token) || "");
  if (!UUID.test(t)) return res.status(400).send(page("<h1>Link inválido</h1>"));

  if (req.method !== "POST") {
    return res.status(200).send(page(`<h1 style="font:700 24px Georgia,serif">Cancelar inscrição?</h1><p>Você deixará de receber o Ponto Cego.</p><form method="post" action="/descadastrar?t=${t}"><input type="hidden" name="t" value="${t}"><button style="background:#B84A27;color:#fff;border:0;padding:13px 26px;font:700 15px Helvetica,Arial,sans-serif;border-radius:2px;cursor:pointer">Sim, cancelar</button></form>`));
  }

  const admin = createAdminClient();
  const { data } = await admin.from("subscribers").update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() }).eq("token", t).select("email").maybeSingle();
  if (data?.email) await pullFromProvider(data.email);
  return res.status(200).send(page(`<h1 style="font:700 24px Georgia,serif">Inscrição cancelada</h1><p>Você não vai mais receber o Ponto Cego. Se foi sem querer, é só se inscrever de novo.</p><p><a href="/assinar" style="color:#B84A27">Voltar a assinar</a></p>`));
}
