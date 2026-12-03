// Diagnóstico do envio de e-mail: confere variáveis, chave da Sender, grupo, DNS do domínio e (opcional) faz um envio real.
// Nunca devolve valores de chaves, só "preenchida / vazia".
import { promises as dns } from "dns";
import { providerName } from "./provider";
import * as sender from "./sender";

const ok = (nome, detalhe) => ({ nome, status: "ok", detalhe });
const aviso = (nome, detalhe, como) => ({ nome, status: "aviso", detalhe, como });
const erro = (nome, detalhe, como) => ({ nome, status: "erro", detalhe, como });

/** Traduz o erro cru da Sender/Brevo para algo que dá para agir. */
export function explainEmailError(message) {
  const m = String(message || "");
  if (/SENDER_API_KEY não configurada/i.test(m)) return "A variável SENDER_API_KEY não está na Vercel (ou está vazia). Cadastre em Settings > Environment Variables e faça Redeploy.";
  if (/SENDER_FROM_EMAIL não configurado/i.test(m)) return "A variável SENDER_FROM_EMAIL não está na Vercel. Coloque o e-mail remetente (ex.: edicao@ptcego.com.br) e faça Redeploy.";
  if (/\((401|403)\)/.test(m)) return "A Sender recusou a chave. Gere uma nova em Sender > Settings > API access tokens, cole em SENDER_API_KEY (sem espaços) e faça Redeploy.";
  if (/domain|verif|sender.*not|from/i.test(m) && /\((400|422)\)/.test(m)) return "A Sender não aceita este remetente. O domínio ptcego.com.br precisa estar VERIFICADO na Sender (Settings > Domains) com os registros DNS dela, ou use um remetente verificado em SENDER_FROM_EMAIL.";
  if (/\((400|422)\)/.test(m)) return "A Sender rejeitou os dados enviados (veja o texto do erro). O motivo mais comum é remetente/domínio não verificado.";
  if (/Grupo .* não encontrado/i.test(m)) return "Crie na Sender um grupo chamado exatamente \"Ponto Cego\" (Subscribers > Groups) ou preencha SENDER_GROUP_ID.";
  if (/fetch failed|ENOTFOUND|ETIMEDOUT/i.test(m)) return "Não consegui falar com a Sender (rede). Tente de novo em instantes.";
  return null;
}

async function txt(host) {
  try { return (await dns.resolveTxt(host)).map((p) => p.join("")); } catch { return []; }
}

export async function runEmailDiagnosis({ sendTo } = {}) {
  const checks = [];
  const mode = providerName();
  const has = (k) => Boolean(String(process.env[k] || "").trim());

  // 1) Variáveis
  checks.push(ok("Provedor ativo", `EMAIL_PROVIDER = ${mode}`));
  for (const k of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "CRON_SECRET", "APP_URL"]) {
    checks.push(has(k) ? ok(`Variável ${k}`, "preenchida") : erro(`Variável ${k}`, "vazia ou ausente", "Cadastre na Vercel > Settings > Environment Variables e faça Redeploy."));
  }
  if (mode !== "brevo") {
    checks.push(has("SENDER_API_KEY") ? ok("Variável SENDER_API_KEY", "preenchida") : erro("Variável SENDER_API_KEY", "vazia ou ausente", "Sender > Settings > API access tokens > crie e cole na Vercel."));
    checks.push(has("SENDER_FROM_EMAIL") ? ok("Variável SENDER_FROM_EMAIL", process.env.SENDER_FROM_EMAIL) : erro("Variável SENDER_FROM_EMAIL", "vazia ou ausente", "Coloque o remetente verificado, ex.: edicao@ptcego.com.br."));
  }

  // 2) Sender: chave e grupo
  if (mode !== "brevo" && has("SENDER_API_KEY")) {
    try {
      await sender.findBlocked(); // GET /groups + GET /groups/{id}/subscribers
      checks.push(ok("Sender: chave e grupo", "A chave funciona e o grupo foi encontrado."));
    } catch (e) {
      checks.push(erro("Sender: chave e grupo", e.message.slice(0, 400), explainEmailError(e.message) || "Confira a chave e o grupo \"Ponto Cego\" na Sender."));
    }
  }

  // 3) DNS do domínio
  const domain = (process.env.SENDER_FROM_EMAIL || "edicao@ptcego.com.br").split("@")[1] || "ptcego.com.br";
  try {
    let mx = [];
    try { mx = await dns.resolveMx(domain); } catch {}
    const mxHosts = mx.map((x) => x.exchange.toLowerCase());
    checks.push(mxHosts.some((h) => h.includes("improvmx"))
      ? ok("DNS: recebimento (ImprovMX)", "MX do ImprovMX encontrado: respostas e oi@/edicao@ chegam no Gmail.")
      : aviso("DNS: recebimento (ImprovMX)", mxHosts.length ? "MX encontrado: " + mxHosts.join(", ") : "Nenhum MX encontrado em " + domain, "No ImprovMX, abra o domínio e copie os 2 registros MX para o DNS (onde o domínio foi registrado/Vercel)."));

    const all = await txt(domain);
    const spf = all.filter((t) => /^v=spf1/i.test(t));
    if (!spf.length) checks.push(erro("DNS: SPF", "Nenhum registro SPF em " + domain, "Crie UM registro TXT com v=spf1 incluindo ImprovMX e Sender (veja as instruções da Sender)."));
    else if (spf.length > 1) checks.push(erro("DNS: SPF", `Há ${spf.length} registros SPF separados. Só pode existir UM: com dois, os e-mails caem no spam ou são recusados.`, "Junte tudo em um único TXT, ex.: v=spf1 include:spf.improvmx.com include:(o include que a Sender mostrar) ~all"));
    else {
      const faltaImprov = !/improvmx/i.test(spf[0]);
      checks.push(faltaImprov
        ? aviso("DNS: SPF", spf[0], "O SPF não inclui o ImprovMX (include:spf.improvmx.com). Confira também o include da Sender na tela de domínio dela.")
        : ok("DNS: SPF", spf[0] + "  (confira se também tem o include que a Sender pede)"));
    }
    const dmarc = (await txt("_dmarc." + domain)).filter((t) => /^v=DMARC1/i.test(t));
    checks.push(dmarc.length ? ok("DNS: DMARC", dmarc[0]) : aviso("DNS: DMARC", "Sem DMARC.", "Recomendado: TXT em _dmarc.ptcego.com.br com v=DMARC1; p=none; rua=mailto:oi@ptcego.com.br (Gmail/Yahoo exigem para remetentes em volume)."));
  } catch (e) {
    checks.push(aviso("DNS", "Não consegui consultar o DNS: " + e.message));
  }

  // 4) Envio real (só se pediram)
  if (sendTo) {
    try {
      const r = await (mode === "brevo" ? import("./brevo") : Promise.resolve(sender)).then((m) => m.sendTransactionalEmail({
        toEmail: sendTo,
        subject: "Diagnóstico Ponto Cego: envio de teste",
        htmlContent: "<p>Se você recebeu este e-mail, o envio pela " + (mode === "brevo" ? "Brevo" : "Sender") + " está funcionando.</p>",
      }));
      checks.push(ok("Envio de teste", `Aceito pelo provedor para ${sendTo}. ${r?.message || ""} Confira a caixa de entrada e o spam.`));
    } catch (e) {
      checks.push(erro("Envio de teste", e.message.slice(0, 500), explainEmailError(e.message) || "Veja o texto do erro acima."));
    }
  }
  return { mode, domain, checks };
}
