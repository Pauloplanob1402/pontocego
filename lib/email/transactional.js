// E-mails avulsos do site: confirmação de cadastro e link de nova senha do admin.
import { sendTransactionalEmail } from "./provider";
import { site, remetenteEmail } from "../site";
import { firstName } from "../names";

const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const serif = "Georgia,'Times New Roman',serif", sans = "Helvetica,Arial,sans-serif";
export const appUrl = () => (process.env.APP_URL || site.url).replace(/\/$/, "");

function shell({ titulo, corpo, botaoHref, botaoTxt, rodape, preheader = "" }) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:#F9F7F2"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9F7F2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px">
<tr><td align="center" style="padding:8px 0 16px;border-bottom:3px double #141413"><a href="${appUrl()}" style="text-decoration:none"><span style="font:900 34px ${serif};color:#141413">Ponto Cego</span></a></td></tr>
<tr><td style="padding:28px 8px 8px"><h1 style="font:700 26px/1.2 ${serif};margin:0 0 14px;color:#141413">${esc(titulo)}</h1>${corpo}</td></tr>
<tr><td style="padding:8px 8px 24px"><a href="${botaoHref}" style="display:inline-block;background:#B84A27;color:#ffffff;font:700 15px ${sans};text-decoration:none;padding:14px 28px;border-radius:2px">${esc(botaoTxt)}</a></td></tr>
<tr><td style="padding:0 8px 24px;font:13px/1.6 ${sans};color:#57554E">O botão não funciona? Copie e cole este endereço no navegador:<br><span style="word-break:break-all;color:#B84A27">${esc(botaoHref)}</span><br><br>${rodape}</td></tr>
</table></td></tr></table></body></html>`;
}
const p = (t) => `<p style="font:16px/1.7 ${sans};margin:0 0 12px;color:#141413">${t}</p>`;

export async function sendConfirmationEmail({ email, nome, token, next = "" }) {
  // `next` (ex.: /edicoes/008) leva a pessoa de volta para a edição que ela estava lendo, já aberta por inteiro.
  const link = `${appUrl()}/api/confirm?t=${encodeURIComponent(token)}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  const oi = firstName(nome);
  return sendTransactionalEmail({
    toEmail: email, toName: nome || undefined,
    subject: "Confirme sua inscrição no Ponto Cego",
    htmlContent: shell({
      preheader: "Um clique e você recebe o Ponto Cego 2 vezes por semana, de graça.",
      titulo: "Falta só um clique",
      corpo: p(oi ? `Olá, ${esc(oi)}.` : "Olá.") + p("Falta só um clique para você começar a receber o Ponto Cego, 2 vezes por semana: uma história que você acha que conhece, contada com o detalhe psicológico que ninguém viu. Leitura de 6 minutos, de graça. Confirme que este e-mail é seu:"),
      botaoHref: link, botaoTxt: "Confirmar minha inscrição",
      rodape: "Se você não pediu isso, é só ignorar este e-mail: nada será enviado.<br><br><b>Este e-mail caiu no spam?</b> Clique em “Não é spam” e salve " + esc(remetenteEmail()) + " nos seus contatos. Assim as próximas edições chegam na caixa de entrada.",
    }),
    textContent: `Olá. Falta só um clique para você receber o Ponto Cego 2 vezes por semana, de graça (leitura de 6 minutos). Confirme sua inscrição: ${link} Se você não pediu isso, ignore este e-mail. — Equipe Ponto Cego`,
  });
}

/** "Já assino": link que abre a edição completa neste aparelho. Vale enquanto a pessoa estiver ativa na lista. */
export async function sendAccessLinkEmail({ email, nome, token, next = "" }) {
  const link = `${appUrl()}/api/entrar?t=${encodeURIComponent(token)}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  const oi = firstName(nome);
  return sendTransactionalEmail({
    toEmail: email, toName: nome || undefined,
    subject: "Seu link de acesso ao Ponto Cego",
    htmlContent: shell({
      titulo: "Abra a edição completa",
      corpo: p(oi ? `Olá, ${esc(oi)}.` : "Olá.") + p("Este é o seu link de acesso. Ao abrir, este aparelho passa a mostrar as edições completas, sem pedir nada de novo."),
      botaoHref: link, botaoTxt: "Abrir a edição completa",
      rodape: "Não foi você quem pediu? É só ignorar este e-mail: ninguém consegue entrar sem ele. Não encaminhe este e-mail, o link é só seu.",
    }),
    textContent: `Seu link de acesso ao Ponto Cego: ${link}`,
  });
}

export async function sendWelcomeEmail({ email, nome }) {
  const oi = firstName(nome);
  return sendTransactionalEmail({
    toEmail: email, toName: nome || undefined,
    subject: oi ? `Bem-vindo ao Ponto Cego, ${oi}` : "Bem-vindo ao Ponto Cego",
    htmlContent: shell({
      preheader: "2 vezes por semana, uma história de 6 minutos sobre a psicologia por trás da notícia.",
      titulo: oi ? `Bem-vindo, ${esc(oi)}.` : "Bem-vindo.",
      corpo: p("Você entrou para o Ponto Cego. A partir de agora, <b>2 vezes por semana</b>, chega na sua caixa de entrada uma história que você acha que conhece, contada com o detalhe psicológico que ninguém tinha visto. Leitura de 6 minutos, de graça.")
        + p("Em cada edição: <b>O Espelho</b> (a pergunta que abre), <b>O Ponto Cego</b> (a história), <b>O Desfecho</b> (o número que fecha a ideia), <b>O Radar</b> (as notícias que importam) e <b>A Pausa</b> (um livro e uma pergunta para levar com você). Citamos as fontes e corrigimos erros de forma visível — nossos padrões estão em <a href=\"" + appUrl() + "/padroes-editoriais\" style=\"color:#B84A27\">ptcego.com.br/padroes-editoriais</a>.")
        + p("Dois pedidos rápidos, de quem quer muito acertar com você:")
        + p("<b>1.</b> Salve <b>" + esc(remetenteEmail()) + "</b> nos seus contatos. E se algum e-mail nosso cair em <b>Spam</b> ou <b>Promoções</b>, abra-o e clique em <b>“Não é spam”</b>. É isso que ensina o Gmail a entregar na caixa de entrada.")
        + p("<b>2.</b> Qual assunto a mídia tem medo de tocar hoje? Responda este e-mail com uma palavra só. Lemos cada resposta.")
        + p("Enquanto a próxima não chega, leia a edição mais recente ou explore o arquivo no site.")
        + p("— Equipe Ponto Cego"),
      botaoHref: appUrl() + "/arquivo", botaoTxt: "Ler as edições anteriores",
      rodape: "Você recebe este e-mail porque se inscreveu no Ponto Cego. Pode cancelar a qualquer momento pelo link no rodapé de cada edição. Dúvidas ou correções: " + esc(site.emailContato) + ".",
    }),
    textContent: `${oi ? "Bem-vindo, " + oi + "." : "Bem-vindo."} Você entrou para o Ponto Cego: 2 vezes por semana, uma história de 6 minutos sobre a psicologia por trás da notícia, de graça. Salve ${remetenteEmail()} nos contatos (e, se cair no spam, clique em "Não é spam") e responda este e-mail com uma palavra só: qual assunto a mídia tem medo de tocar hoje? Edições anteriores: ${appUrl()}/arquivo — Equipe Ponto Cego. Para cancelar, use o link no rodapé de cada edição.`,
  });
}

export async function sendPasswordLinkEmail({ email, nome, link }) {
  const oi = firstName(nome);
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
