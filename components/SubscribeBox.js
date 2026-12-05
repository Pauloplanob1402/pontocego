import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { site as S } from "../lib/site";
import { useSite } from "./SiteLayout";
import { cleanName, isValidName, firstName } from "../lib/names";
import { storeName } from "../lib/useReader";

export default function SubscribeBox({ variant = "final" }) {
  const hero = variant === "hero";
  const id = useId();
  const { sub, setSub, showToast } = useSite();
  const naEdicao = useRouter().pathname === "/edicoes/[numero]"; // no muro: depois de assinar, a edição abre completa
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const f = e.target;
    const nome = cleanName(f.elements.nome.value);
    const email = f.elements.email.value.trim();
    if (!isValidName(nome)) { setErr("Como podemos te chamar? Escreva seu nome, só com letras."); f.elements.nome.focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr("Confira o e-mail. Ele precisa ter um @ e um ponto."); f.elements.email.focus(); return; }
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email, next: naEdicao ? window.location.pathname : "", pc_isca: f.elements.pc_isca ? f.elements.pc_isca.value : "" }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 400 && j.erro === "nome_invalido") { setErr("Esse nome não parece certo. Use só letras, por favor."); setBusy(false); return; }
      if (r.status === 400 && j.erro === "email_invalido") { setErr("Confira o e-mail. Ele precisa ter um @ e um ponto."); setBusy(false); return; }
      if (!r.ok || !j.ok) throw new Error();
      const primeiro = j.nome || firstName(nome);
      storeName(primeiro); // o site passa a te chamar pelo nome neste aparelho
      setSub({ done: true, email, nome: primeiro, pending: !!j.pending, acesso: j.acesso || "" });
      if (j.acesso === "liberado") window.dispatchEvent(new Event("pc-acesso")); // sem confirmação por e-mail: abre a edição completa já
      showToast(j.pending ? `${primeiro}, falta só confirmar no seu e-mail.` : `Pronto, ${primeiro}. Você está na lista.`);
    } catch (_) {
      setErr("Não foi possível agora. Tente de novo em instantes.");
    }
    setBusy(false);
  }

  const oi = sub.nome ? `${sub.nome}, ` : "";
  const msgAcesso = sub.acesso === "liberado" ? "Abrindo a edição completa…"
    : sub.acesso === "link" ? `Enviamos um link de acesso para ${sub.email}. Abra-o para ler a edição completa. Se não achar, olhe o Spam.` : "";
  const titOk = sub.acesso === "liberado" ? `${oi}abrindo a edição` : sub.acesso === "link" ? "Você já está na lista" : sub.pending ? `${oi}falta um clique` : `Pronto${sub.nome ? `, ${sub.nome}` : ""}. Você está na lista`;

  if (sub.done && hero) {
    return (
      <div className="hero-ok" aria-live="polite">
        <h2>{titOk}</h2>
        <p>{msgAcesso || (sub.pending ? `Enviamos um e-mail para ${sub.email}. Clique em “Confirmar minha inscrição”. Se não achar, olhe o Spam e clique em “Não é spam”.${naEdicao ? " Depois do clique, esta edição abre completa." : ""}` : `A próxima edição chega amanhã de manhã em ${sub.email}. Se não chegar, olhe o Spam e as Promoções e clique em “Não é spam”.`)}</p>
      </div>
    );
  }

  const campos = (
    <>
      <label className="sr" htmlFor={id + "n"}>Como podemos te chamar?</label>
      <input id={id + "n"} name="nome" type="text" className="f-nome" autoComplete="given-name" maxLength={80} placeholder="Seu nome" required />
      <label className="sr" htmlFor={id}>Seu e-mail</label>
      <input id={id} name="email" type="email" inputMode="email" autoComplete="email" placeholder={hero ? "seu@email.com" : "voce@exemplo.com"} required />
      <input className="hp" type="text" name="pc_isca" tabIndex={-1} autoComplete="off" aria-hidden="true" readOnly data-lpignore="true" data-1p-ignore="true" data-bwignore="true" />
    </>
  );

  if (hero) {
    return (
      <div className="hero-form">
        <form className="subform" onSubmit={onSubmit} noValidate>
          {campos}
          <button className="btn" type="submit" disabled={busy}>{busy ? "Enviando…" : "Quero receber"}</button>
        </form>
        {err && <p className="err" role="alert">{err}</p>}
        <p className="hero-meta">Grátis · toda manhã · cancele quando quiser</p>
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
            ? <>Enviamos um e-mail para {sub.email}. Clique em “Confirmar minha inscrição”. Se não achar, olhe o Spam, clique em “Não é spam” e salve o remetente nos contatos.{naEdicao ? " Depois do clique, esta edição abre completa." : ""}</>
            : <>Confirmamos {sub.email}. A próxima edição chega amanhã de manhã. Se não aparecer, olhe o Spam e as Promoções e clique em “Não é spam”.</>}
        </p>
      </section>
    );
  }

  return (
    <section className={`subbox ${variant}`} aria-labelledby={id + "h"}>
      <span className="kicker">Newsletter diária</span>
      <h2 id={id + "h"}>Receba o Ponto Cego todas as manhãs</h2>
      <p className="lead">O que está por trás das notícias, em 5 minutos. Com o seu nome no topo.</p>
      <form className="subform" onSubmit={onSubmit} noValidate>
        {campos}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Enviando…" : "Quero receber"}</button>
        {err && <p className="err" role="alert">{err}</p>}
      </form>
      <ul className="promise">{S.promessa.map((p) => <li key={p}>{p}</li>)}</ul>
      <p className="dom">Grátis. Cancele quando quiser. Ao assinar, você aceita os <Link href="/termos-de-uso">Termos</Link> e a <Link href="/privacidade">Privacidade</Link>.</p>
    </section>
  );
}
