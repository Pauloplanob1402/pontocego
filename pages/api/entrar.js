// Link do e-mail ("Ler no site" e "link de acesso"): confere o token do leitor, grava o cookie de acesso e volta
// para a edição. O token nunca fica no endereço do navegador (a resposta é um redirecionamento).
// GET /api/entrar?t=<token>&next=/edicoes/008&n=Nome
import { createAdminClient } from "../../lib/supabase/adminClient";
import { gravarAcesso, caminhoSeguro } from "../../lib/leitor";
import { safeGreetingName } from "../../lib/names";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const destino = caminhoSeguro(req.query.next) || "/";
  const nome = safeGreetingName(req.query.n);
  const volta = nome ? `${destino}?n=${encodeURIComponent(nome)}` : destino;

  const t = String(req.query.t || "");
  if (UUID.test(t)) {
    const { data: sub } = await createAdminClient().from("subscribers").select("status").eq("token", t).maybeSingle();
    if (sub && sub.status === "active") gravarAcesso(req, res, t);
  }
  // Token inválido, ainda não confirmado (pending) ou descadastrado: cai na edição, que mostra o convite para assinar.
  return res.redirect(302, volta);
}
