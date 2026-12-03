// E-mails avulsos do site: confirmação de cadastro e link de nova senha do admin.
import { sendTransactionalEmail } from "./provider";
import { site } from "../site";

const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const serif = "Georgia,'Times New Roman',serif", sans = "Helvetica,Arial,sans-serif";
export const appUrl = () => (process.env.APP_URL || site.url).replace(/\/$/, "");

function shell({ titulo, corpo, botaoHref, botaoTxt, rodape }) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:#F9F7F2"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9F7F2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px">
<tr><td align="center" style="padding:8px 0 16px;border-bottom:3px double #141413"><a href="${appUrl()}" style="font:900 34px ${serif};color:#141413;text-decoration:none">Ponto Cego</a></td></tr>
<tr><td style="padding:28px 8px 8px"><h1 style="font:700 26px/1.2 ${serif};margin:0 0 14px;color:#141413">${esc(titulo)}</h1>${corpo}</td></tr>
<tr><td style="padding:8px 8px 24px"><a href="${botaoHref}" style="display:inline-block;background:#B84A27;color:#ffffff;font:700 15px ${sans};text-decoration:none;padding:14px 28px;border-radius:2px">${esc(botaoTxt)}</a></td></tr>
<tr><td style="padding:0 8px 24px;font:13px/1.6 ${sans};color:#57554E">O botão não funciona? Copie e cole este endereço no navegador:<br><span style="word-break:break-all;color:#B84A27">${esc(botaoHref)}</span><br><br>${rodape}</td></tr>
</table></td></tr></table></body></html>`;
}
const p = (t) => `<p style="font:16px/1.7 ${sans};margin:0 0 12px;color:#141413">${t}</p>`;

export async function sendConfirmationEmail({ email, nome, token }) {
  const link = `${appUrl()}/api/confirm?t=${encodeURIComponent(token)}`;
  const oi = (nome || "").trim().split(" ")[0];
  return sendTransactionalEmail({
    toEmail: email, toName: nome || undefined,
    subject: "Confirme sua inscrição no Ponto Cego",
    htmlContent: shell({
      titulo: "Falta só um clique",
      corpo: p(oi ? `Olá, ${esc(oi)}.` : "Olá.") + p("Para começar a receber o Ponto Cego todas as manhãs, confirme que este e-mail é seu:"),
      botaoHref: link, botaoTxt: "Confirmar minha inscrição",
      rodape: "Se você não pediu isso, é só ignorar este e-mail: nada será enviado.",
    }),
    textContent: `Confirme sua inscrição no Ponto Cego: ${link}`,
  });
}

export async function sendWelcomeEmail({ email, nome }) {
  const oi = (nome || "").trim().split(" ")[0];
  return sendTransactionalEmail({
    toEmail: email, toName: nome || undefined,
    subject: "Você está na lista do Ponto Cego",
    htmlContent: shell({
      titulo: "Inscrição confirmada",
      corpo: p(oi ? `Bem-vindo, ${esc(oi)}.` : "Bem-vindo.") + p("A próxima edição chega de manhã na sua caixa de entrada. Para ela não cair no spam, adicione <b>" + esc(site.emailEdicao) + "</b> aos seus contatos.") + p("Quer ver como é? Leia a edição mais recente no site."),
      botaoHref: appUrl() + "/", botaoTxt: "Ler a edição de hoje",
      rodape: "Você pode cancelar a qualquer momento pelo link no rodapé de cada edição.",
    }),
  });
}

export async function sendPasswordLinkEmail({ email, nome, link }) {
  const oi = (nome || "").trim().split(" ")[0];
  return sendTransactionalEmail({
    toEmail: email, toName: nome || undefined,
    subject: "Crie sua nova senha — Ponto Cego",
    htmlContent: shell({
      titulo: "Crie sua nova senha",
      corpo: p(oi ? `Olá, ${esc(oi)}.` : "Olá.") + p("Recebemos um pedido para criar uma nova senha de acesso ao painel do Ponto Cego. É só clicar no botão e escolher a senha:"),
      botaoHref: link, botaoTxt: "Criar nova senha",
      rodape: "Por segurança, o link vale por pouco tempo e só pode ser usado uma vez. Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.",
    }),
    textContent: `Para criar sua nova senha, abra este link: ${link}`,
  });
}
