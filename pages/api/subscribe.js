// Cadastro de leitores (formulário do site). POST { email, pc_isca } — um campo só; nome é opcional (coluna anulável, provedores aceitam sem nome). "pc_isca" é a isca anti-robô.
import { subscribeFromSite, cleanEmail, cleanName, isValidName, firstName, EMAIL_RE } from "../../lib/subscribers";
import { gravarAcesso, caminhoSeguro } from "../../lib/leitor";
import { sendAccessLinkEmail } from "../../lib/email/transactional";
import { allow, clientIp } from "../../lib/throttle";
import { remetenteEmail } from "../../lib/site";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false }); }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (body.pc_isca) { // robôs preenchem, pessoas não. Nunca diz que cadastrou sem ter cadastrado.
    console.warn("[subscribe] campo-isca preenchido: cadastro ignorado.");
    return res.status(400).json({ ok: false, erro: "falha_no_cadastro" });
  }

  const email = cleanEmail(body.email);
  if (email.length > 254 || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, erro: "email_invalido" });

  const nome = cleanName(body.nome); // opcional: o formulário pede só o e-mail
  if (nome && !isValidName(nome)) return res.status(400).json({ ok: false, erro: "nome_invalido" });

  try {
    const next = caminhoSeguro(body.next); // edição que a pessoa estava lendo: volta para ela depois de confirmar
    const r = await subscribeFromSite({ email, nome, next });
    // Sem confirmação por e-mail (DOUBLE_OPTIN=false) o leitor recém-criado já abre a edição completa agora.
    if (r.created) gravarAcesso(req, res, r.token);
    // Quem já estava na lista (ex.: digitou o e-mail no muro de outro aparelho) recebe um link de acesso.
    if (r.existing && allow(`ip:${clientIp(req)}`, 6, 10 * 60 * 1000) && allow(`em:${email}`, 2, 10 * 60 * 1000)) {
      try { await sendAccessLinkEmail({ email, nome: r.nome, token: r.token, next }); } catch (err) { console.error("Link de acesso falhou:", err.message); }
    }
    // O token nunca sai na resposta: só o servidor e o e-mail do próprio leitor o conhecem.
    // remetente é o endereço público de envio: a tela de sucesso pede para o leitor salvá-lo nos contatos.
    return res.status(200).json({ ok: true, pending: r.pending, nome: firstName(nome), acesso: r.created ? "liberado" : "link", remetente: remetenteEmail() });
  } catch (err) {
    console.error("Erro em /api/subscribe:", err.message);
    return res.status(500).json({ ok: false, erro: "falha_no_cadastro" });
  }
}
