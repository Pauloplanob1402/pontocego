// /indicar — o leitor digita o nome e o e-mail de alguém e essa pessoa recebe UM convite (a última edição),
// dizendo quem lembrou dela ou, se o leitor preferir, "alguém que tem o seu contato". O link vem do botão
// no fim de cada edição e leva o TOKEN secreto do leitor (?t=...), o mesmo da enquete: não existe campo
// "seu e-mail", então ninguém consegue indicar em nome de outra pessoa.
import { useState } from "react";
import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import { createAdminClient } from "../lib/supabase/adminClient";

const UUID = /^[0-9a-f-]{36}$/i;

export async function getServerSideProps({ query, res }) {
  res.setHeader("Cache-Control", "no-store");
  const t = String(query.t || "");
  if (t === "teste") return { props: { modo: "teste", t, nome: "" } };
  if (!UUID.test(t)) return { props: { modo: "invalido", t: "", nome: "" } };
  try {
    const { data } = await createAdminClient().from("subscribers").select("nome, status").eq("token", t).maybeSingle();
    if (!data || data.status !== "active") return { props: { modo: "invalido", t: "", nome: "" } };
    return { props: { modo: "ok", t, nome: (data.nome || "").trim() } };
  } catch (_) {
    return { props: { modo: "invalido", t: "", nome: "" } };
  }
}

export default function Indicar({ modo, t, nome }) {
  const [meuNome, setMeuNome] = useState("");
  const [amigoNome, setAmigoNome] = useState("");
  const [amigoEmail, setAmigoEmail] = useState("");
  const [isca, setIsca] = useState(""); // isca anti-robô (nome neutro: o navegador não preenche sozinho)
  const [misterio, setMisterio] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState("");

  async function enviar(e) {
    e.preventDefault();
    setErro(""); setBusy(true);
    try {
      const r = await fetch("/api/referral/create", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t, nome: meuNome, friendNome: amigoNome, friendEmail: amigoEmail, anonymous: misterio, pc_isca: isca }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok || !j.message) throw new Error(j.error || "Não foi possível enviar agora.");
      setFeito(j.message);
      setAmigoNome(""); setAmigoEmail("");
    } catch (err) {
      setErro(err.message);
    }
    setBusy(false);
  }

  if (modo === "invalido") {
    return (
      <SiteLayout title="Lembrou de alguém?" path="/indicar" noindex>
        <div className="wrap">
          <div className="pagehead">
            <h1 tabIndex={-1}>Este link não funcionou</h1>
            <p className="muted">Para convidar alguém, use o botão de indicação que está no fim de cada edição que chega no seu e-mail.</p>
            <p className="acao"><Link className="btn" href="/assinar">Quero receber o Ponto Cego</Link></p>
          </div>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout title="Lembrou de alguém?" description="Aqui falamos com gente inteligente — e gente inteligente fala de ideias. Convide alguém para essa conversa." path="/indicar" noindex>
      <div className="wrap">
        <div className="pagehead">
          <h1 tabIndex={-1}>Lembrou de alguém?</h1>
          <p className="muted">Aqui falamos com gente inteligente — e gente inteligente fala de ideias. Indique o nome e o e-mail de alguém que vai gostar de entrar nessa conversa.</p>
        </div>

        <div className="ind">
          {modo === "teste" ? (
            <div className="ind-ok"><h2>É o e-mail de teste</h2><p>Aqui, nas edições reais, o leitor preenche o formulário. No teste ele fica desativado para ninguém receber e-mail sem querer.</p></div>
          ) : feito ? (
            <div className="ind-ok" aria-live="polite">
              <h2>✓ {feito}</h2>
              <p>Se ela entrar na lista, avisamos você. Lembrou de mais alguém?</p>
              <button type="button" className="btn" onClick={() => setFeito("")}>Convidar outra mente curiosa</button>
            </div>
          ) : (
            <form onSubmit={enviar} noValidate>
              <fieldset className="ind-choice">
                <legend>Como a pessoa vai saber de você?</legend>
                <label><input type="radio" name="ind-assinatura" checked={!misterio} onChange={() => setMisterio(false)} /> Assinar com o meu nome</label>
                <label><input type="radio" name="ind-assinatura" checked={misterio} onChange={() => setMisterio(true)} /> Enviar no mistério: “Alguém que tem o seu contato lembrou de você”</label>
              </fieldset>
              {!nome && !misterio && (
                <div className="ind-field">
                  <label htmlFor="ind-meu-nome">Seu nome (é o que seu amigo vai ver)</label>
                  <input id="ind-meu-nome" value={meuNome} onChange={(e) => setMeuNome(e.target.value)} maxLength={80} autoComplete="given-name" placeholder="Ex.: Paulo" required />
                </div>
              )}
              <div className="ind-field">
                <label htmlFor="ind-amigo-nome">Nome de quem você quer convidar</label>
                <input id="ind-amigo-nome" value={amigoNome} onChange={(e) => setAmigoNome(e.target.value)} maxLength={80} autoComplete="off" placeholder="Ex.: Fulano" required />
              </div>
              <div className="ind-field">
                <label htmlFor="ind-amigo-email">E-mail dessa pessoa</label>
                <input id="ind-amigo-email" type="email" inputMode="email" value={amigoEmail} onChange={(e) => setAmigoEmail(e.target.value)} autoComplete="off" placeholder="email@da-pessoa.com" required />
              </div>
              <input className="hp" type="text" name="pc_isca" tabIndex={-1} autoComplete="off" aria-hidden="true" readOnly data-lpignore="true" data-1p-ignore="true" data-bwignore="true" value={isca} onChange={(e) => setIsca(e.target.value)} />
              {erro && <p className="ind-err" role="alert">{erro}</p>}
              <button className="btn" type="submit" disabled={busy}>{busy ? "Enviando…" : "Convidar para essa conversa"}</button>
              <p className="ind-hint">A pessoa recebe um único e-mail, avisando que o Ponto Cego está em fase beta, e só entra na lista se ela mesma decidir se inscrever. Se não quiser receber mais nada, sai com um clique. Convide só quem você conhece e que ia gostar.</p>
            </form>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
