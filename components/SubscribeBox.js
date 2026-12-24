import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { site as S } from "../lib/site";
import { useSite } from "./SiteLayout";
import { avisoCaixa } from "../lib/site";
import { storeName } from "../lib/useReader";
import { trackEvent } from "../lib/analytics";

export default function SubscribeBox({ variant = "final", botao = "Quero receber grátis" }) {
  const hero = variant === "hero";
  const id = useId();
  const { sub, setSub, showToast } = useSite();
  const router = useRouter();
  const naEdicao = router.pathname === "/edicoes/[numero]"; // no muro: depois de assinar, a edição abre completa
  const origem = naEdicao ? "edicao" : `${router.pathname}:${variant}`;
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const f = e.target;
    const email = f.elements.email.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { trackEvent("assinatura_falha", { origem, motivo: "email_invalido" }); setErr("Confira o e-mail. Ele precisa ter um @ e um ponto."); f.elements.email.focus(); return; }
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, next: naEdicao ? window.location.pathname : "", pc_isca: f.elements.pc_isca ? f.elements.pc_isca.value : "" }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 400 && j.erro === "email_invalido") { trackEvent("assinatura_falha", { origem, motivo: "email_invalido" }); setErr("Confira o e-mail. Ele precisa ter um @ e um ponto."); setBusy(false); return; }
      if (!r.ok || !j.ok) throw new Error("servidor");
      trackEvent("assinatura_enviada", { origem, pagina: router.pathname });
      const primeiro = j.nome || "";
      if (primeiro) storeName(primeiro); // quem já tinha nome na lista continua sendo chamado por ele neste aparelho
      setSub({ done: true, email, nome: primeiro, pending: !!j.pending, acesso: j.acesso || "", remetente: j.remetente || "" });
      if (j.acesso === "liberado") window.dispatchEvent(new Event("pc-acesso")); // sem confirmação por e-mail: abre a edição completa já
      showToast(j.pending ? "Falta só confirmar no seu e-mail." : "Pronto. Você está na lista.");
    } catch (_) {
      trackEvent("assinatura_falha", { origem, motivo: _.message === "servidor" ? "servidor" : "rede" });
      setErr("Não foi possível agora. Tente de novo em instantes.");
    }
    setBusy(false);
  }

  const oi = sub.nome ? `${sub.nome}, ` : "";
  const AVISO_CAIXA = avisoCaixa(sub.remetente);
  const msgAcesso = sub.acesso === "liberado" ? "Abrindo a edição completa…"
    : sub.acesso === "link" ? `Enviamos um link de acesso para ${sub.email}. Abra-o para ler a edição completa. ${AVISO_CAIXA}` : "";
  const titOk = sub.acesso === "liberado" ? `${oi}abrindo a edição` : sub.acesso === "link" ? "Você já está na lista" : sub.pending ? `${oi}falta um clique` : `Pronto${sub.nome ? `, ${sub.nome}` : ""}. Você está na lista`;

  if (sub.done && hero) {
    return (
      <div className="hero-ok" aria-live="polite">
        <h2>{titOk}</h2>
        <p>{msgAcesso || (sub.pending ? `Enviamos um e-mail para ${sub.email}. Clique em “Confirmar minha inscrição”. ${AVISO_CAIXA}${naEdicao ? " Depois do clique, esta edição abre completa." : ""}` : `Você recebe o Ponto Cego 2 vezes por semana em ${sub.email}. ${AVISO_CAIXA}`)}</p>
      </div>
    );
  }

  const campos = (
    <>
      <label className="sr" htmlFor={id}>Seu e-mail</label>
      <input id={id} name="email" type="email" inputMode="email" autoComplete="email" placeholder="Seu e-mail" required />
      <input className="hp" type="text" name="pc_isca" tabIndex={-1} autoComplete="off" aria-hidden="true" readOnly data-lpignore="true" data-1p-ignore="true" data-bwignore="true" />
    </>
  );

  if (hero) {
    return (
      <div className="hero-form">
        <form className="subform" onSubmit={onSubmit} noValidate>
          {campos}
          <button className="btn" type="submit" disabled={busy}>{busy ? "Enviando…" : botao}</button>
        </form>
        {err && <p className="err" role="alert">{err}</p>}
        <p className="hero-meta">{S.heroMeta}</p>
      </div>
    );
  }

  if (sub.done) {
    return (
      <section className={`subbox ok ${variant}`} aria-live="polite">
        <span className="kicker">Tudo certo</span>
        <h2>{titOk}</h2>
        <p className="lead">
          {msgAcesso ? msgAcesso : sub.pending
            ? <>Enviamos um e-mail para {sub.email}. Clique em “Confirmar minha inscrição”. {AVISO_CAIXA}{naEdicao ? " Depois do clique, esta edição abre completa." : ""}</>
            : <>Confirmamos {sub.email}. Você recebe o Ponto Cego 2 vezes por semana. {AVISO_CAIXA}</>}
        </p>
      </section>
    );
  }

  return (
    <section className={`subbox ${variant}`} aria-labelledby={id + "h"}>
      <span className="kicker">Newsletter gratuita</span>
      <h2 id={id + "h"}>Terça e sexta, 6 minutos. Você lê, responde a pergunta e vê o que quase ninguém viu.</h2>
      <p className="lead">Uma história de 6 minutos sobre o detalhe psicológico por trás da notícia. Grátis, direto no seu e-mail.</p>
      <form className="subform" onSubmit={onSubmit} noValidate>
        {campos}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Enviando…" : botao}</button>
        {err && <p className="err" role="alert">{err}</p>}
      </form>
      <ul className="promise">{S.promessa.map((p) => <li key={p}>{p}</li>)}</ul>
      <p className="dom">Grátis. Um e-mail, confirma em 1 clique, sai quando quiser. Ao assinar, você aceita os <Link href="/termos-de-uso">Termos</Link> e a <Link href="/privacidade">Privacidade</Link>.</p>
    </section>
  );
}
