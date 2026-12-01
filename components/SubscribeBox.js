import { useId, useState } from "react";
import Link from "next/link";
import { site as S } from "../lib/site";
import { useSite } from "./SiteLayout";

export default function SubscribeBox({ variant = "final" }) {
  const id = useId();
  const { sub, setSub, showToast } = useSite();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const f = e.target;
    const email = f.elements.email.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr("Confira o e-mail. Ele precisa ter um @ e um ponto."); f.elements.email.focus(); return; }
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website: f.elements.website ? f.elements.website.value : "" }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error();
      setSub({ done: true, email, pending: !!j.pending });
      showToast(j.pending ? "Falta só confirmar no seu e-mail." : "Você está na lista.");
    } catch (_) {
      setErr("Não foi possível agora. Tente de novo em instantes.");
    }
    setBusy(false);
  }

  if (sub.done) {
    return (
      <section className={`subbox ok ${variant}`} aria-live="polite">
        <span className="kicker">Tudo certo</span>
        <h2>{sub.pending ? "Confirme no seu e-mail" : "Você está na lista"}</h2>
        <p className="lead">
          {sub.pending
            ? <>Enviamos um e-mail para {sub.email}. Abra e clique em “Confirmar minha inscrição” para ativar. Se não achar, olhe o spam.</>
            : <>Confirmamos {sub.email}. A próxima edição chega amanhã de manhã.</>}
        </p>
      </section>
    );
  }

  return (
    <section className={`subbox ${variant}`} aria-labelledby={id + "h"}>
      <span className="kicker">Newsletter diária</span>
      <h2 id={id + "h"}>Receba o Ponto Cego todas as manhãs</h2>
      <p className="lead">O detalhe psicológico por trás do que está nas notícias, num e-mail que você lê em cinco minutos.</p>
      <form className="subform" onSubmit={onSubmit} noValidate>
        <label className="sr" htmlFor={id}>Seu e-mail</label>
        <input id={id} name="email" type="email" inputMode="email" autoComplete="email" placeholder="voce@exemplo.com" required />
        <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button className="btn" type="submit" disabled={busy}>{busy ? "Enviando…" : "Quero receber"}</button>
        {err && <p className="err" role="alert">{err}</p>}
      </form>
      <ul className="promise">{S.promessa.map((p) => <li key={p}>{p}</li>)}</ul>
      <p className="dom">Enviado por {S.emailEdicao}. Adicione o endereço aos seus contatos para a edição não cair no spam. Ao se inscrever, você concorda com os <Link href="/termos-de-uso">Termos</Link> e a <Link href="/privacidade">Política de Privacidade</Link>.</p>
    </section>
  );
}
