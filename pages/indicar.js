// /indicar — o leitor digita o nome e o e-mail de um amigo e o amigo recebe UMA edição de cortesia
// dizendo "enviada através de Fulano, que lembrou de você". O link vem do botão "Mandar uma cortesia"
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
  const [website, setWebsite] = useState(""); // isca anti-robô
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState("");

  async function enviar(e) {
    e.preventDefault();
    setErro(""); setBusy(true);
    try {
      const r = await fetch("/api/referral/create", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t, nome: meuNome, friendNome: amigoNome, friendEmail: amigoEmail, website }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "Não foi possível enviar agora.");
      setFeito(j.message || "Pronto! A cortesia está a caminho.");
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
            <p className="muted">Para mandar uma cortesia, use o botão “Mandar uma cortesia” que está no fim de cada edição que chega no seu e-mail.</p>
            <p className="acao"><Link className="btn" href="/assinar">Quero receber o Ponto Cego</Link></p>
          </div>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout title="Lembrou de alguém?" description="Indique um amigo: ele recebe uma edição de cortesia, com o seu nome." path="/indicar" noindex>
      <div className="wrap">
        <div className="pagehead">
          <h1 tabIndex={-1}>Lembrou de alguém?</h1>
          <p className="muted">Digite o nome e o e-mail da pessoa. Ela recebe uma edição de cortesia, de graça, com o aviso de que foi você quem lembrou dela.</p>
        </div>

        <div className="ind">
          {modo === "teste" ? (
            <div className="ind-ok"><h2>É o e-mail de teste</h2><p>Aqui, nas edições reais, o leitor preenche o formulário. No teste ele fica desativado para ninguém receber e-mail sem querer.</p></div>
          ) : feito ? (
            <div className="ind-ok" aria-live="polite">
              <h2>✓ {feito}</h2>
              <p>Se ela entrar na lista, avisamos você. Lembrou de mais alguém?</p>
              <button type="button" className="btn" onClick={() => setFeito("")}>Indicar outra pessoa</button>
            </div>
          ) : (
            <form onSubmit={enviar} noValidate>
              {!nome && (
                <div className="ind-field">
                  <label htmlFor="ind-meu-nome">Seu nome (é o que seu amigo vai ver)</label>
                  <input id="ind-meu-nome" value={meuNome} onChange={(e) => setMeuNome(e.target.value)} maxLength={80} autoComplete="given-name" placeholder="Ex.: Paulo" required />
                </div>
              )}
              <div className="ind-field">
                <label htmlFor="ind-amigo-nome">Nome de quem você quer indicar</label>
                <input id="ind-amigo-nome" value={amigoNome} onChange={(e) => setAmigoNome(e.target.value)} maxLength={80} autoComplete="off" placeholder="Ex.: Fulano" required />
              </div>
              <div className="ind-field">
                <label htmlFor="ind-amigo-email">E-mail dessa pessoa</label>
                <input id="ind-amigo-email" type="email" inputMode="email" value={amigoEmail} onChange={(e) => setAmigoEmail(e.target.value)} autoComplete="off" placeholder="email@da-pessoa.com" required />
              </div>
              <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} />
              {erro && <p className="ind-err" role="alert">{erro}</p>}
              <button className="btn" type="submit" disabled={busy}>{busy ? "Enviando…" : "Mandar a cortesia"}</button>
              <p className="ind-hint">A pessoa recebe um único e-mail e só entra na lista se ela mesma decidir se inscrever. Indique só quem você conhece e que ia gostar.</p>
            </form>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
