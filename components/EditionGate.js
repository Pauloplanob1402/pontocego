import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import SubscribeBox from "./SubscribeBox";
import { useSite } from "./SiteLayout";
import { avisoCaixa } from "../lib/site";
import { sourceToHtml } from "../lib/newsletter/html";

const temFlag = () => /(?:^|;\s*)pc_ok=1/.test(document.cookie);

/**
 * Edição cortada (e.locked): se este aparelho já é de um assinante (cookie pc_ok), busca a edição completa em
 * /api/leitura e troca o texto na tela. Quem não assina nunca recebe o resto: ele não está na página, no JSON
 * nem no cache da CDN. A página não pisca o convite para o assinante: o script do _document marca <html class="pc-ok">
 * antes de pintar e o CSS troca o convite por "Abrindo a edição completa…".
 */
export function useFullEdition(e) {
  const { showToast } = useSite();
  const [full, setFull] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => { setFull(null); }, [e.id]);
  useEffect(() => { // cadastro sem confirmação por e-mail: o SubscribeBox avisa que o acesso foi liberado
    const on = () => setTick((t) => t + 1);
    window.addEventListener("pc-acesso", on);
    return () => window.removeEventListener("pc-acesso", on);
  }, []);
  useEffect(() => { // voltou do link do e-mail (?c=1): avisa e limpa o endereço
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.get("c") === "1") {
        u.searchParams.delete("c");
        window.history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
        showToast("Acesso liberado. Boa leitura!");
      }
    } catch (_) { /* sem URL API: segue */ }
  }, [showToast]);

  useEffect(() => {
    if (!e.locked || !temFlag()) return undefined;
    let vivo = true;
    document.documentElement.classList.add("pc-ok");
    fetch(`/api/leitura?n=${encodeURIComponent(e.id)}`, { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { if (vivo && j && j.ok) setFull(j.edition); else throw new Error("sem acesso"); })
      .catch(() => { if (vivo) document.documentElement.classList.remove("pc-ok"); }); // acesso vencido ou erro: volta o convite
    return () => { vivo = false; };
  }, [e.id, e.locked, tick]);

  return { edition: full || e, assinante: !!full }; // assinante = a edição completa veio de /api/leitura
}

const Lock = () => (
  <svg className="gate-lock" width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M8 1a4 4 0 0 0-4 4v2H3v8h10V7h-1V5a4 4 0 0 0-4-4Zm-2.5 4a2.5 2.5 0 0 1 5 0v2h-5V5Z" />
  </svg>
);

/** "Também na edição de hoje": aperitivos do que está trancado (títulos do Radar, a Pausa). O desfecho NÃO entra: mostrar o número final antes do cadastro entrega a resposta e mata a curiosidade. */
export function LockedTeasers({ e }) {
  const radar = (e.radar || []).filter((r) => r.titulo);
  const tipo = e.pausa && e.pausa.indicacao && e.pausa.indicacao.tipo;
  if (!radar.length && !tipo) return null;
  return (
    <section className="lt-sec gate-teasers" aria-label="Também na edição de hoje">
      <header><span className="kicker">Também na edição de hoje</span></header>
      <ul>
        {radar.map((r, n) => (
          <li key={n}><Lock /><span className="gt-k">No Radar{r.tag ? ` · ${r.tag}` : ""}</span><span className="gt-t">{r.titulo}</span>{(r.fontes || []).length > 0 && <span className="gt-src">Fontes: {r.fontes.map((x, k) => <span key={k}>{k > 0 && " · "}<span dangerouslySetInnerHTML={{ __html: sourceToHtml(x, "") }} /></span>)}</span>}</li>
        ))}
        {tipo && <li><Lock /><span className="gt-k">A Pausa</span><span className="gt-t">{tipo === "Para ler" ? "O livro do dia e uma pergunta só para você" : "A indicação do dia e uma pergunta só para você"}</span></li>}
      </ul>
    </section>
  );
}

/** Convite no ponto do corte. A classe .gate-card é o cssSelector do JSON-LD de conteúdo com cadastro (Google). */
export function GateCard({ e }) {
  const livre = e.format === "livre";
  const itens = livre
    ? ["O resto do texto, até o fim", "A ideia que fica", "As próximas edições, 2 vezes por semana, no seu e-mail"]
    : [
      "O resto da história e a ideia-chave",
      e.foraDeSerie && e.foraDeSerie.numero ? "O desfecho: o número que ninguém espera" : null,
      (e.radar || []).length ? `No Radar: ${e.radar.length} notas sobre o que está em alta hoje` : null,
      "A Pausa: a indicação do dia e uma pergunta para você",
      "As próximas edições, 2 vezes por semana, no seu e-mail",
    ].filter(Boolean);

  return (
    <>
      <div className="gate-loading" role="status" aria-live="polite">Abrindo a edição completa…</div>
      <section className="gate-card" aria-label="Continue lendo">
        <span className="kicker">Restam {e.restamMin} min de leitura</span>
        <h2>Continue lendo de graça</h2>
        <p className="gate-sub">Esta edição continua para assinantes gratuitos. Deixe seu e-mail e abra o texto completo na hora. Depois, você recebe o Ponto Cego 2 vezes por semana.</p>
        <ul className="gate-list">{itens.map((t) => <li key={t}>{t}</li>)}</ul>
        <SubscribeBox variant="hero" botao="Abrir a edição grátis" />
        <JaAssino />
      </section>
    </>
  );
}

/** "Já assino": manda um link de acesso para o e-mail (se ele estiver na lista). A resposta é sempre a mesma. */
function JaAssino() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState("idle"); // idle | enviando | enviado | erro
  const [remetente, setRemetente] = useState("");
  async function enviar(ev) {
    ev.preventDefault();
    const email = ev.target.elements.email.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setEstado("erro"); return; }
    setEstado("enviando");
    try {
      const r = await fetch("/api/entrar-por-email", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, next: router.asPath.split("?")[0], pc_isca: ev.target.elements.pc_isca.value }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setRemetente(j.remetente || "");
      setEstado(r.ok ? "enviado" : "erro");
    } catch (_) { setEstado("erro"); }
  }
  if (estado === "enviado") return <p className="gate-ja ok" role="status">Pronto. Se este e-mail estiver na lista, o link de acesso chega em instantes. {avisoCaixa(remetente)}</p>;
  if (!aberto) return <p className="gate-ja"><button type="button" className="link" onClick={() => setAberto(true)}>Já assino. Receber link de acesso</button></p>;
  return (
    <form className="gate-ja-form" onSubmit={enviar} noValidate>
      <label htmlFor="ja-email" className="kicker">Seu e-mail de assinante</label>
      <div className="subform">
        <input id="ja-email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="voce@exemplo.com" required />
        <input className="hp" name="pc_isca" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button className="btn" type="submit" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando…" : "Enviar link"}</button>
      </div>
      {estado === "erro" && <p className="err" role="alert">Confira o e-mail e tente de novo.</p>}
    </form>
  );
}
