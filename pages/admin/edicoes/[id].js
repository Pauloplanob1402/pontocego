import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import AdminLayout from "../../../components/AdminLayout";
import { requireAdmin } from "../../../lib/supabase/requireAdmin";
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { adminFetch } from "../../../lib/adminFetch";
import { EMPTY_CONTENT, EMPTY_LIVRE, isLivre, finalizeLivre, normalizeContent, missingFields, estimateReadMin, TEMAS_RADAR } from "../../../lib/newsletter/edition";
import { sanitizeHtml, markdownToHtml, parseLivre } from "../../../lib/newsletter/html";
import { LIVRE_PROMPT, LIVRE_TEMPLATE } from "../../../lib/newsletter/prompt";
import { temas } from "../../../lib/site";
import { parseEdition, applyOps, TEMPLATE, AI_PROMPT } from "../../../lib/newsletter/paste";

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  const admin = createAdminClient();
  const { count: activeCount } = await admin.from("subscribers").select("id", { count: "exact", head: true }).eq("status", "active");
  const base = { adminUser: auth.props.adminUser, activeCount: activeCount || 0, adminEmail: auth.props.adminUser.email };

  if (context.params.id === "nova") {
    const { data: last } = await admin.from("editions").select("number").order("number", { ascending: false }).limit(1);
    const next = String((last && last[0] ? parseInt(last[0].number, 10) : 0) + 1).padStart(3, "0");
    const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // horário de Brasília
    return { props: { ...base, edition: { id: null, number: next, edition_date: hoje, subject: "", preheader: "", content: context.query.formato === "livre" ? EMPTY_LIVRE() : EMPTY_CONTENT(), is_pilot: false, published: false, status: "draft", scheduled_at: null } } };
  }
  const { data } = await admin.from("editions").select("*").eq("id", context.params.id).maybeSingle();
  if (!data) return { notFound: true };
  return { props: { ...base, edition: { ...data, content: normalizeContent(data.content) } } };
}

const TIPOS = [["p", "Parágrafo"], ["h", "Subtítulo"], ["quote", "Frase em destaque"]];
const toLocalInput = (iso) => { if (!iso) return ""; const d = new Date(iso); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

function F({ label, hint, children }) { return <div className="form-field"><label>{label}</label>{children}{hint && <div className="hint">{hint}</div>}</div>; }

export default function EditorEdicao({ adminUser, edition, activeCount, adminEmail }) {
  const router = useRouter();
  const [ed, setEd] = useState(edition);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState("");
  const [html, setHtml] = useState(null);
  const [testTo, setTestTo] = useState(adminEmail || "");
  const [quando, setQuando] = useState(toLocalInput(edition.scheduled_at));
  const [colado, setColado] = useState("");
  const [limpar, setLimpar] = useState(true);
  const [pasteInfo, setPasteInfo] = useState(null);
  const [radarColado, setRadarColado] = useState("");
  const [radarInfo, setRadarInfo] = useState(null);
  const [showFields, setShowFields] = useState(!!edition.id);
  const c = ed.content;
  const isL = isLivre(c);
  const editorRef = useRef(null);
  const [, setTick] = useState(0);
  const bump = () => setTick((n) => n + 1);
  useEffect(() => {
    if (!isL || !editorRef.current) return;
    editorRef.current.innerHTML = c.html || "";
    try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (_) {}
    bump();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const contentNow = () => (isL ? { ...c, html: sanitizeHtml(editorRef.current ? editorRef.current.innerHTML : c.html) } : c);
  const locked = ed.status === "sending";

  const upd = (fn) => { const next = JSON.parse(JSON.stringify(ed.content)); fn(next); setEd((e) => ({ ...e, content: next })); };
  const setF = (k, v) => setEd((e) => ({ ...e, [k]: v }));
  const derived = isL ? finalizeLivre(contentNow()) : { ...c, title: c.angulo.titulo };
  const faltando = missingFields(derived, { skipLinks: ed.status === "sent" });

  const payload = () => ({
    id: ed.id, number: ed.number, edition_date: ed.edition_date, subject: ed.subject || derived.title, preheader: ed.preheader || derived.pontoCego,
    is_pilot: ed.is_pilot, content: isL ? derived : { ...c, title: c.angulo.titulo, readMin: Number(c.readMin) > 0 ? Number(c.readMin) : estimateReadMin(c) },
  });

  async function salvar(silencioso) {
    setBusy("save"); if (!silencioso) setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/edition-save", payload());
    setBusy("");
    if (!ok) { setMsg({ erro: true, t: json.error || "Não foi possível salvar." }); return null; }
    const saved = { ...json.edition, content: normalizeContent(json.edition.content) };
    setEd(saved);
    if (!ed.id) router.replace(`/admin/edicoes/${saved.id}`, undefined, { shallow: false });
    if (!silencioso) setMsg({ t: "Salvo." });
    return saved;
  }

  async function preview() {
    setBusy("prev");
    const { ok, json } = await adminFetch("/api/admin/edition-preview", { number: ed.number, edition_date: ed.edition_date, preheader: ed.preheader, content: derived });
    setBusy("");
    if (ok) setHtml(json.html); else setMsg({ erro: true, t: json.error || "Não foi possível gerar a prévia." });
  }

  async function teste() {
    const saved = await salvar(true); if (!saved) return;
    setBusy("test"); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/edition-send-test", { id: saved.id, toEmail: testTo });
    setBusy("");
    setMsg(ok ? { t: `Teste enviado para ${json.toEmail}. Confira a caixa de entrada (e o spam).` } : { erro: true, t: json.error || "Não foi possível enviar o teste." });
  }

  async function enviarAgora() {
    if (faltando.length) return setMsg({ erro: true, t: "Complete a edição antes de enviar: " + faltando.join("; ") + "." });
    if (!window.confirm(`Enviar a edição nº ${ed.number} AGORA para ${activeCount} leitor(es) ativo(s)? Não dá para desfazer.`)) return;
    let resend = false;
    if (ed.status === "sent") { if (!window.confirm("Esta edição JÁ FOI enviada. Reenviar faz todos receberem de novo. Continuar?")) return; resend = true; }
    const saved = await salvar(true); if (!saved) return;
    setBusy("send"); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/edition-send", { id: saved.id, resend });
    setBusy("");
    if (!ok) return setMsg({ erro: true, t: json.error || "O envio falhou." });
    setMsg({ t: `Enviada para ${json.recipientCount} leitor(es) e publicada no site.` });
    router.replace(router.asPath);
  }

  async function agendar() {
    if (!quando) return setMsg({ erro: true, t: "Escolha o dia e a hora." });
    const saved = await salvar(true); if (!saved) return;
    setBusy("sched"); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/edition-schedule", { id: saved.id, scheduledAt: new Date(quando).toISOString() });
    setBusy("");
    if (!ok) return setMsg({ erro: true, t: json.error || "Não foi possível agendar." });
    setMsg({ t: "Agendada. O envio sai na primeira passada do cron depois desse horário (hoje: 1x por dia, 08h de Brasília)." });
    router.replace(router.asPath);
  }

  async function acao(action, confirmar) {
    if (!ed.id) return;
    if (confirmar && !window.confirm(confirmar)) return;
    let id = ed.id;
    if (action === "publish") {
      // Publica o que está NA TELA: confere os campos do formulário e salva antes (o servidor só enxerga o que está salvo)
      if (faltando.length) return setMsg({ erro: true, t: "Complete a edição antes de publicar: " + faltando.join("; ") + "." });
      const saved = await salvar(true); if (!saved) return;
      id = saved.id;
    }
    setBusy(action); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/edition-action", { id, action });
    setBusy("");
    if (!ok) return setMsg({ erro: true, t: json.error || "Não foi possível." });
    router.replace(router.asPath);
    if (action === "publish" || action === "unpublish") setF("published", action === "publish");
    if (action === "unschedule") setEd((e) => ({ ...e, status: "draft", scheduled_at: null }));
  }

  const tagSel = (value, onChange, nomes = temas.map((t) => t.nome)) => (
    <select className="adm-in" value={value} onChange={(e) => onChange(e.target.value)}>
      {!value ? <option value="">Escolha o tema</option> : null}
      {!nomes.includes(value) && value ? <option>{value}</option> : null}
      {nomes.map((n) => <option key={n}>{n}</option>)}
    </select>
  );

  const moveBloco = (i, d) => upd((x) => { const j = i + d; if (j < 0 || j >= x.angulo.corpo.length) return; const t = x.angulo.corpo[i]; x.angulo.corpo[i] = x.angulo.corpo[j]; x.angulo.corpo[j] = t; });


  function preencher() {
    if (!colado.trim()) return setPasteInfo({ erro: true, t: "Cole o texto da edição na caixa primeiro." });
    if (colado.trim() === TEMPLATE.trim()) return setPasteInfo({ erro: true, t: "Isso ainda é o modelo de exemplo. Troque pelo texto da sua edição (ou use o modelo só para ver o formato)." });
    const r = parseEdition(colado, temas);
    if (!r.filled) return setPasteInfo({ erro: true, t: "Não encontrei nada para preencher nesse texto." });
    if (limpar && ed.id && !window.confirm("Isto vai SUBSTITUIR todo o conteúdo atual desta edição pelo texto colado. Continuar?")) return;
    setEd((e) => ({ ...e, subject: limpar ? "" : e.subject, ...r.ed, content: applyOps(limpar ? EMPTY_CONTENT() : e.content, r.ops) }));
    setShowFields(false);
    setPasteInfo({
      t: r.fallback
        ? "Não achei marcadores (Título:, # PONTO CEGO…), então coloquei o texto inteiro no Ponto Cego. Use \"Revisar campos\" para ajustar ou complete as outras seções."
        : `Preenchi ${r.filled} campo(s). Veja o resumo abaixo e use "Revisar campos" se quiser ajustar.`,
      ignored: r.ignored,
      warnings: r.warnings,
    });
  }
  // Colar só o Radar (ex.: notas do dia que chegam depois da edição já colada):
  // reaproveita o mesmo leitor da edição inteira e aplica só as operações do Radar,
  // sem tocar no resto da edição. As 3 notas atuais são substituídas pelo texto colado.
  function preencherRadar() {
    if (!radarColado.trim()) return setRadarInfo({ erro: true, t: "Cole o bloco do Radar na caixa primeiro." });
    const texto = /^\s*#?\s*no radar\b/im.test(radarColado) ? radarColado : "# NO RADAR\n" + radarColado;
    const r = parseEdition(texto, temas);
    const ops = r.ops.filter((o) => o.path[0] === "radar");
    const notas = new Set(ops.map((o) => o.path[1])).size;
    if (!notas) return setRadarInfo({ erro: true, t: "Não encontrei nenhuma nota nesse texto. Confira se veio com Nota 1, Título:, Tema:, Texto: e Fontes:." });
    setEd((e) => {
      const base = JSON.parse(JSON.stringify(e.content));
      base.radar = base.radar.map(() => ({ tag: "", titulo: "", texto: "", fontes: [] }));
      return { ...e, content: applyOps(base, ops) };
    });
    setRadarInfo({
      t: `Pronto: ${notas} nota(s) do Radar preenchida(s) abaixo. Confira e clique em Salvar.`,
      warnings: (r.warnings || []).filter((w) => /^No Radar/.test(w)),
      ignored: r.ignored,
    });
  }
  async function copiar(texto, ok) {
    try { await navigator.clipboard.writeText(texto); setPasteInfo({ t: ok }); } catch { setPasteInfo({ erro: true, t: "Não consegui copiar. Selecione e copie manualmente." }); }
  }
  // Sugerir assunto / Sugerir livro: monta o pedido com o histórico das edições e copia para colar numa IA.
  async function sugerir(kind) {
    const k = ed.content || {};
    const context = { titulo: (k.angulo && k.angulo.titulo) || k.title || "", tema: (k.angulo && k.angulo.tag) || k.tag || "", pontoCego: k.pontoCego || "", livre: isLivre(k) };
    setPasteInfo({ t: "Montando o pedido com o histórico das suas edições…" });
    const { ok, json } = await adminFetch("/api/admin/suggest-prompt", { kind, id: ed.id || null, context });
    if (!ok) return setPasteInfo({ erro: true, t: json.error || "Não consegui montar o pedido." });
    await copiar(json.prompt, kind === "livro"
      ? (context.livre ? "Pedido copiado (já exclui os livros que você indicou antes). Cole numa IA, escolha uma opção e use a indicação no fim do texto." : `Pedido copiado (já exclui os livros que você indicou antes). Cole numa IA, escolha uma opção e traga as linhas Tipo, Título, Autor, Por que e Pergunta sob "# A PAUSA".`)
      : `Pedido copiado (considera as ${json.total} edições já feitas). Cole numa IA, escolha uma opção e use o Tema e a Cena no campo "Tema de hoje" das instruções.`);
  }

  // ---------- Editor livre ----------
  const run = (cmd, val = null) => { if (editorRef.current) editorRef.current.focus(); document.execCommand(cmd, false, val); bump(); };
  const fmt = (tag) => run("formatBlock", tag);
  const addLink = () => {
    const u = window.prompt("Endereço do link (ex.: https://...)");
    if (!u) return;
    run("createLink", /^(https?:\/\/|mailto:)/i.test(u.trim()) ? u.trim() : "https://" + u.trim());
  };
  const addBox = () => {
    const t = (window.getSelection() ? window.getSelection().toString() : "").trim() || "Escreva aqui o destaque";
    run("insertHTML", `<div class="box"><p>${t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p></div><p><br></p>`);
  };
  function cleanClipboardHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("b").forEach((b) => { if (/font-weight\s*:\s*normal/i.test(b.getAttribute("style") || "")) { b.replaceWith(...b.childNodes); } });
    doc.querySelectorAll("span").forEach((sp) => {
      const st = sp.getAttribute("style") || "";
      let inner = sp.innerHTML;
      if (/font-weight\s*:\s*(bold|[6-9]00)/i.test(st)) inner = `<strong>${inner}</strong>`;
      if (/font-style\s*:\s*italic/i.test(st)) inner = `<em>${inner}</em>`;
      sp.outerHTML = inner;
    });
    return doc.body.innerHTML;
  }
  function onPasteLivre(e) {
    const html = e.clipboardData.getData("text/html") || "";
    const text = e.clipboardData.getData("text/plain") || "";
    if (!html && !text) return;
    e.preventDefault();
    const structural = /<(p|h[1-6]|ul|ol|li|blockquote|strong|em|a)\b/i.test(html);
    const out = structural ? sanitizeHtml(cleanClipboardHtml(html)) : sanitizeHtml(markdownToHtml(text));
    run("insertHTML", out || text);
  }
  function preencherLivre() {
    if (!colado.trim()) return setPasteInfo({ erro: true, t: "Cole o texto da edição na caixa primeiro." });
    if (colado.trim() === LIVRE_TEMPLATE.trim()) return setPasteInfo({ erro: true, t: "Isso ainda é o modelo de exemplo. Troque pelo texto da sua edição." });
    const r = parseLivre(colado, temas);
    const tagId = r.tag ? (temas.find((t) => t.nome === r.tag) || {}).id : null;
    upd((x) => {
      if (r.title) x.title = r.title;
      if (r.dek) x.dek = r.dek;
      if (r.tag) x.tag = r.tag;
      if (tagId) x.tags = [tagId];
      if (r.autor) x.autor = r.autor;
      if (r.pontoCego) x.pontoCego = r.pontoCego;
      if (r.ideia) x.ideia = r.ideia;
      if (r.fontes.length) x.fontes = r.fontes;
    });
    if (r.subject) setF("subject", r.subject);
    if (r.bodyMd && editorRef.current) editorRef.current.innerHTML = sanitizeHtml(markdownToHtml(r.bodyMd));
    bump();
    setPasteInfo({ t: "Pronto: campos e texto preenchidos. Ajuste o que quiser abaixo e clique em Salvar." + (r.nota ? ` Critério da escolha do assunto: ${r.nota}` : "") });
  }

  const statusTxt = { draft: "Rascunho", scheduled: "Agendada", sending: "Enviando…", sent: "Enviada", failed: "Falhou" }[ed.status] || ed.status;

  return (
    <AdminLayout title={ed.id ? `Edição nº ${ed.number}` : "Nova edição"} adminUser={adminUser} actions={<Link className="admin-btn secondary" href="/admin/edicoes">← Edições</Link>}>
      {msg && <div className={`admin-alert ${msg.erro ? "error" : "ok"}`}>{msg.t}</div>}
      {locked && <div className="admin-alert">Esta edição está sendo enviada agora. Espere terminar para editar.</div>}
      <div className="adm-editor">
        {isL ? (
        <div>
          <details className="adm-paste" open={!ed.id}>
            <summary>Colar a edição inteira (texto da IA)</summary>
            <p className="sub">Cole o texto completo: título, linha fina, tema, descoberta, a história e a ideia que fica. O sistema separa tudo sozinho. Se o texto não tiver esses marcadores, ele vira só o corpo da história.</p>
            <textarea className="adm-paste-box" placeholder={"# Título da edição\nLinha fina: ...\nTema: Comportamento\nDescoberta: ...\n\nO texto da história, um parágrafo por linha.\n\n## Subtítulo\n\n> Frase em destaque\n\nIdeia que fica: ..."} value={colado} onChange={(e) => setColado(e.target.value)} disabled={locked} />
            <div className="adm-actions">
              <button type="button" className="admin-btn" onClick={preencherLivre} disabled={locked}>Preencher tudo</button>
              <button type="button" className="admin-btn secondary" onClick={() => setColado(LIVRE_TEMPLATE)}>Inserir modelo</button>
              <button type="button" className="admin-btn secondary" onClick={() => copiar(LIVRE_PROMPT, "Prompt copiado. Cole numa IA, informe o tema do dia e traga a resposta para cá.")}>Copiar prompt para IA</button>
              <button type="button" className="admin-btn secondary" onClick={() => sugerir("assunto")}>Sugerir assunto</button>
              <button type="button" className="admin-btn secondary" onClick={() => sugerir("livro")}>Sugerir livro</button>
            </div>
            {pasteInfo && <div className={`admin-alert ${pasteInfo.erro ? "error" : "ok"}`} style={{ marginTop: 12 }}>{pasteInfo.t}</div>}
          </details>

          <section className="adm-sec">
            <h2>A história</h2>
            <F label="Título"><input className="adm-in" value={c.title} onChange={(e) => upd((x) => { x.title = e.target.value; })} /></F>
            <F label="Linha fina" hint="Uma frase que completa o título e dá vontade de ler."><textarea style={{ minHeight: 60 }} value={c.dek} onChange={(e) => upd((x) => { x.dek = e.target.value; })} /></F>
            <div className="adm-grid2">
              <F label="Tema">{tagSel(c.tag, (v) => upd((x) => { x.tag = v; }))}</F>
              <F label="Autor"><input className="adm-in" value={c.autor} onChange={(e) => upd((x) => { x.autor = e.target.value; })} /></F>
            </div>
            <label className="adm-label">Texto</label>
            <div className="lv-toolbar" onMouseDown={(e) => e.preventDefault()}>
              <button type="button" onClick={() => run("bold")}><b>N</b></button>
              <button type="button" onClick={() => run("italic")}><i>I</i></button>
              <button type="button" onClick={() => fmt("h2")}>Título</button>
              <button type="button" onClick={() => fmt("h3")}>Subtítulo</button>
              <button type="button" onClick={() => fmt("p")}>Texto normal</button>
              <button type="button" onClick={() => run("insertUnorderedList")}>• Lista</button>
              <button type="button" onClick={() => run("insertOrderedList")}>1. Lista</button>
              <button type="button" onClick={() => fmt("blockquote")}>“ Frase em destaque</button>
              <button type="button" onClick={addBox}>▣ Caixa</button>
              <button type="button" onClick={() => run("insertHorizontalRule")}>••• Separador</button>
              <button type="button" onClick={addLink}>🔗 Link</button>
            </div>
            <p className="adm-note">Muro de cadastro: escreva <b>[corte]</b> em um parágrafo só dele, logo depois da frase mais tensa (de 110 a 180 palavras desde o início). O site mostra só até ali para quem ainda não assina; o e-mail sai completo, sem o marcador. Sem [corte], o site corta sozinho perto de 130 palavras.</p>
            <div ref={editorRef} className="lv-editor" contentEditable suppressContentEditableWarning data-placeholder="Clique aqui e escreva, ou cole o texto. Para formatar, selecione e use os botões acima." onInput={bump} onPaste={onPasteLivre} />
            <F label="A ideia que fica" hint="Aparece em destaque no fim, com botão de WhatsApp. É a frase que a pessoa vai querer mandar."><textarea style={{ minHeight: 70 }} value={c.ideia} onChange={(e) => upd((x) => { x.ideia = e.target.value; })} /></F>
            <F label="Fontes (uma por linha)" hint="Cole o link na mesma linha. Ex.: Título, Veículo (2015) https://... O link chega clicável no e-mail e no site."><textarea value={(c.fontes || []).join("\n")} onChange={(e) => upd((x) => { x.fontes = e.target.value.split("\n"); })} /></F>
          </section>
        </div>
        ) : (
        <div>
          <details className="adm-paste" open={!ed.id}>
            <summary>Colar edição inteira</summary>
            <p className="sub">Cole aqui o texto completo da edição e clique em <b>Preencher campos</b>. Os campos abaixo são preenchidos de uma vez e você ajusta o que quiser. Com \"Substituir tudo\" marcado, o que não vier no texto é limpo; desmarcado, só muda o que estiver no texto colado.</p>
            <textarea className="adm-paste-box" placeholder={"Descoberta: ...\n\n# ESPELHO DO DIA\nPergunta: ...\n\n# PONTO CEGO\nTítulo: ...\nTexto:\nParágrafo 1\nParágrafo 2\n..."} value={colado} onChange={(e) => setColado(e.target.value)} disabled={locked} />
            <div className="adm-actions">
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: ".88rem", margin: "0 0 12px" }}><input type="checkbox" checked={limpar} onChange={(e) => setLimpar(e.target.checked)} /> Substituir tudo: limpar os campos que não vieram no texto colado</label>
              <button type="button" className="admin-btn" onClick={preencher} disabled={locked}>Preencher campos</button>
              <button type="button" className="admin-btn secondary" onClick={() => setColado(TEMPLATE)}>Inserir modelo</button>
              <button type="button" className="admin-btn secondary" onClick={() => copiar(AI_PROMPT, "Instruções copiadas. Cole numa IA, complete o assunto no final e traga a resposta para cá.")}>Copiar instruções para IA</button>
              <button type="button" className="admin-btn secondary" onClick={() => sugerir("assunto")}>Sugerir assunto</button>
              <button type="button" className="admin-btn secondary" onClick={() => sugerir("livro")}>Sugerir livro</button>
            </div>
            {pasteInfo && (
              <div className={`admin-alert ${pasteInfo.erro ? "error" : "ok"}`} style={{ marginTop: 12 }}>
                {pasteInfo.t}
                {pasteInfo.warnings && pasteInfo.warnings.length > 0 && <div style={{ marginTop: 8, fontSize: ".88rem", fontWeight: 600 }}>Confira antes de salvar:<ul style={{ margin: "4px 0 0 18px", fontWeight: 400 }}>{pasteInfo.warnings.map((w, k) => <li key={k}>{w}</li>)}</ul></div>}
                {pasteInfo.ignored && pasteInfo.ignored.length > 0 && <div style={{ marginTop: 6, fontSize: ".82rem" }}>Linhas que não consegui encaixar em nenhum campo: {pasteInfo.ignored.map((l) => `"${l.slice(0, 50)}"`).join(" · ")}</div>}
              </div>
            )}
          </details>
          <div className="adm-actions" style={{ marginBottom: 16 }}>
            <button type="button" className="admin-btn secondary" onClick={() => setShowFields((v) => !v)}>{showFields ? "Esconder campos" : "Revisar campos"}</button>
          </div>
          {!showFields && (
          <section className="adm-sec adm-summary">
            <h2>Resumo da edição</h2>
            <dl>
              <dt>Título</dt><dd>{c.angulo.titulo || <em>vazio</em>}</dd>
              <dt>Descoberta</dt><dd>{c.pontoCego || <em>vazio</em>}</dd>
              <dt>Espelho do Dia</dt><dd>{c.espelho.texto || <em>vazio</em>}</dd>
              <dt>Citação do Dia</dt><dd>{c.citacao.frase || <em>vazio</em>}</dd>
              <dt>Ponto Cego</dt><dd>{c.angulo.corpo.filter((b) => b.x.trim()).length} bloco(s) de texto</dd>
              <dt>No Radar</dt><dd>{c.radar.filter((r) => r.titulo.trim()).length} de 3 notas</dd>
              <dt>Desfecho do Ponto Cego</dt><dd>{c.foraDeSerie.titulo || <em>vazio</em>}</dd>
              <dt>A Pausa</dt><dd>{c.pausa.indicacao.titulo || <em>vazio</em>}</dd>
            </dl>
          </section>
          )}
          {showFields && (
            <>
          <section className="adm-sec">
            <h2>Espelho do Dia</h2><p className="sub">Um gancho curto e psicológico para abrir a leitura.</p>
            <F label="Pergunta de abertura"><textarea value={c.espelho.texto} onChange={(e) => upd((x) => { x.espelho.texto = e.target.value; })} /></F>
            <F label="Linha de apoio"><textarea style={{ minHeight: 60 }} value={c.espelho.sub} onChange={(e) => upd((x) => { x.espelho.sub = e.target.value; })} /></F>
          </section>

          <section className="adm-sec">
            <h2>Citação do Dia</h2><p className="sub">Uma frase de alguém famoso que conversa com o tema. Abra o link e confira antes de enviar.</p>
            <F label="Frase (sem aspas)"><textarea style={{ minHeight: 60 }} value={c.citacao.frase} onChange={(e) => upd((x) => { x.citacao.frase = e.target.value; })} /></F>
            <F label="Autor" hint="Ex.: Nome, ocasião (ano)"><input className="adm-in" value={c.citacao.autor} onChange={(e) => upd((x) => { x.citacao.autor = e.target.value; })} /></F>
            <F label="Fonte com link"><input className="adm-in" value={c.citacao.fonte} onChange={(e) => upd((x) => { x.citacao.fonte = e.target.value; })} /></F>
          </section>

          <section className="adm-sec">
            <h2>O Ponto Cego</h2><p className="sub">A história principal: fato, psicologia e narrativa, com uma ideia-chave para levar.</p>
            <div className="adm-grid2">
              <F label="Tema">{tagSel(c.angulo.tag, (v) => upd((x) => { x.angulo.tag = v; }))}</F>
              <F label="Autor"><input className="adm-in" value={c.angulo.autor} onChange={(e) => upd((x) => { x.angulo.autor = e.target.value; })} /></F>
            </div>
            <F label="Título"><input className="adm-in" value={c.angulo.titulo} onChange={(e) => upd((x) => { x.angulo.titulo = e.target.value; })} /></F>
            <F label="Linha fina (dek)"><textarea style={{ minHeight: 60 }} value={c.angulo.dek} onChange={(e) => upd((x) => { x.angulo.dek = e.target.value; })} /></F>
            <label className="adm-label">Texto</label>
            <p className="adm-note">Muro de cadastro: escreva <b>[corte]</b> sozinho em uma linha, logo depois da frase mais tensa (de 110 a 180 palavras desde o início). O site mostra só até ali para quem ainda não assina; o e-mail sai completo, sem o marcador. Sem [corte], o site corta sozinho perto de 130 palavras.</p>
            {c.angulo.corpo.map((b, i) => (
              <div className="adm-block" key={i}>
                <select value={b.t} onChange={(e) => upd((x) => { x.angulo.corpo[i].t = e.target.value; })}>{TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                <textarea style={b.t === "h" ? { minHeight: 44 } : undefined} value={b.x} onChange={(e) => upd((x) => { x.angulo.corpo[i].x = e.target.value; })} />
                <div className="adm-actions">
                  <button type="button" className="admin-btn secondary sm" onClick={() => moveBloco(i, -1)} aria-label="Subir">↑</button>
                  <button type="button" className="admin-btn secondary sm" onClick={() => moveBloco(i, 1)} aria-label="Descer">↓</button>
                  <button type="button" className="admin-btn danger sm" onClick={() => upd((x) => { x.angulo.corpo.splice(i, 1); if (!x.angulo.corpo.length) x.angulo.corpo.push({ t: "p", x: "" }); })} aria-label="Remover">✕</button>
                </div>
              </div>
            ))}
            <div className="adm-actions" style={{ marginBottom: 16 }}>
              {TIPOS.map(([v, t]) => <button key={v} type="button" className="admin-btn secondary sm" onClick={() => upd((x) => { x.angulo.corpo.push({ t: v, x: "" }); })}>+ {t}</button>)}
            </div>
            <F label="A ideia-chave" hint="A frase que a pessoa vai querer copiar e mandar no WhatsApp."><textarea style={{ minHeight: 60 }} value={c.angulo.ideiaChave} onChange={(e) => upd((x) => { x.angulo.ideiaChave = e.target.value; })} /></F>
            <F label="Para aplicar agora"><textarea style={{ minHeight: 60 }} value={c.angulo.paraLevar} onChange={(e) => upd((x) => { x.angulo.paraLevar = e.target.value; })} /></F>
            <F label="Fontes (uma por linha)" hint="Cole o link na mesma linha. Ex.: Título, Veículo (2015) https://... O link chega clicável no e-mail e no site."><textarea value={c.angulo.fontes.join("\n")} onChange={(e) => upd((x) => { x.angulo.fontes = e.target.value.split("\n"); })} /></F>
          </section>

          <section className="adm-sec">
            <h2>No Radar</h2><p className="sub">Três notas curtas sobre o que está em alta hoje: título, tema, texto e fontes.</p>
            <details className="adm-paste" open>
              <summary>Colar Radar inteiro</summary>
              <p className="sub">Cole aqui o bloco inteiro do Radar (as 3 notas de uma vez) e clique em <b>Preencher as 3 notas</b>. Só o Radar muda; o resto da edição fica como está.</p>
              <textarea className="adm-paste-box" placeholder={"# NO RADAR\nNota 1\nTítulo: ...\nTema: Brasil\nTexto: ...\nFontes:\n- Título da matéria, Veículo (18/12) https://...\n- Título da matéria, Veículo (18/12) https://...\nNota 2\n..."} value={radarColado} onChange={(e) => setRadarColado(e.target.value)} disabled={locked} />
              <div className="adm-actions">
                <button type="button" className="admin-btn" onClick={preencherRadar} disabled={locked}>Preencher as 3 notas</button>
              </div>
              {radarInfo && (
                <div className={`admin-alert ${radarInfo.erro ? "error" : "ok"}`} style={{ marginTop: 12 }}>
                  {radarInfo.t}
                  {radarInfo.warnings && radarInfo.warnings.length > 0 && <div style={{ marginTop: 8, fontSize: ".88rem", fontWeight: 600 }}>Confira antes de salvar:<ul style={{ margin: "4px 0 0 18px", fontWeight: 400 }}>{radarInfo.warnings.map((w, k) => <li key={k}>{w}</li>)}</ul></div>}
                  {radarInfo.ignored && radarInfo.ignored.length > 0 && <div style={{ marginTop: 6, fontSize: ".82rem" }}>Linhas que não consegui encaixar em nenhum campo: {radarInfo.ignored.map((l) => `\"${l.slice(0, 50)}\"`).join(" · ")}</div>}
                </div>
              )}
            </details>
            {c.radar.map((r, i) => (
              <div className="adm-note" key={i}>
                <strong style={{ fontSize: ".85rem" }}>Nota {i + 1}</strong>
                <div className="adm-grid2" style={{ marginTop: 8 }}>
                  <F label="Tema">{tagSel(r.tag, (v) => upd((x) => { x.radar[i].tag = v; }), TEMAS_RADAR)}</F>
                  <F label="Título"><input className="adm-in" value={r.titulo} onChange={(e) => upd((x) => { x.radar[i].titulo = e.target.value; })} /></F>
                </div>
                <F label="Texto"><textarea style={{ minHeight: 70 }} value={r.texto} onChange={(e) => upd((x) => { x.radar[i].texto = e.target.value; })} /></F>
                {r.pontoCego ? <F label="Ponto cego (edição antiga; o Radar novo não usa)"><textarea style={{ minHeight: 70 }} value={r.pontoCego} onChange={(e) => upd((x) => { x.radar[i].pontoCego = e.target.value; })} /></F> : null}
                <F label="Fontes (uma por linha)" hint="Ex.: Título da matéria, Veículo (7/12) https://... O link chega clicável no e-mail e no site."><textarea style={{ minHeight: 60 }} value={(r.fontes || []).join("\n")} onChange={(e) => upd((x) => { x.radar[i].fontes = e.target.value.split("\n"); })} /></F>
              </div>
            ))}
          </section>

          <section className="adm-sec">
            <h2>Desfecho do Ponto Cego</h2><p className="sub">O número ou detalhe inesperado que fecha a história principal. Aparece logo depois do texto do Ponto Cego.</p>
            <div className="adm-grid2">
              <F label="Número em destaque" hint="Ex.: ≈ 50%"><input className="adm-in" value={c.foraDeSerie.numero} onChange={(e) => upd((x) => { x.foraDeSerie.numero = e.target.value; })} /></F>
              <F label="Legenda do número"><input className="adm-in" value={c.foraDeSerie.legenda} onChange={(e) => upd((x) => { x.foraDeSerie.legenda = e.target.value; })} /></F>
            </div>
            <F label="Título"><input className="adm-in" value={c.foraDeSerie.titulo} onChange={(e) => upd((x) => { x.foraDeSerie.titulo = e.target.value; })} /></F>
            <F label="Texto"><textarea value={c.foraDeSerie.texto} onChange={(e) => upd((x) => { x.foraDeSerie.texto = e.target.value; })} /></F>
            <F label="Para a conversa de hoje"><textarea style={{ minHeight: 60 }} value={c.foraDeSerie.conversa} onChange={(e) => upd((x) => { x.foraDeSerie.conversa = e.target.value; })} /></F>
            <F label="Fonte"><input className="adm-in" value={c.foraDeSerie.fonte} onChange={(e) => upd((x) => { x.foraDeSerie.fonte = e.target.value; })} /></F>
          </section>

          <section className="adm-sec">
            <h2>A Pausa</h2><p className="sub">Fechamento humano, uma indicação cultural e uma pergunta para o leitor responder.</p>
            <F label="Texto de fechamento"><textarea value={c.pausa.texto} onChange={(e) => upd((x) => { x.pausa.texto = e.target.value; })} /></F>
            <div className="adm-grid3">
              <F label="Tipo"><select className="adm-in" value={c.pausa.indicacao.tipo} onChange={(e) => upd((x) => { x.pausa.indicacao.tipo = e.target.value; })}>{["Para ler", "Para ouvir", "Para assistir", "Para visitar"].map((t) => <option key={t}>{t}</option>)}</select></F>
              <F label="Título"><input className="adm-in" value={c.pausa.indicacao.titulo} onChange={(e) => upd((x) => { x.pausa.indicacao.titulo = e.target.value; })} /></F>
              <F label="Autor e ano"><input className="adm-in" value={c.pausa.indicacao.autor} onChange={(e) => upd((x) => { x.pausa.indicacao.autor = e.target.value; })} /></F>
            </div>
            <F label="Por que indicar"><textarea style={{ minHeight: 60 }} value={c.pausa.indicacao.porque} onChange={(e) => upd((x) => { x.pausa.indicacao.porque = e.target.value; })} /></F>
            <F label="Pergunta para o leitor responder"><textarea style={{ minHeight: 60 }} value={c.pausa.pergunta} onChange={(e) => upd((x) => { x.pausa.pergunta = e.target.value; })} /></F>
          </section>
            </>
          )}
        </div>
        )}

        <div className="adm-side">
          <section className="adm-sec" style={{ marginBottom: 0 }}>
            <h2>Edição</h2>
            <p className="sub">Situação: <span className="adm-badge">{statusTxt}</span> {ed.published ? <span className="adm-badge ok">No site</span> : <span className="adm-badge">Oculta</span>}</p>
            <div className="adm-grid2">
              <F label="Número"><input className="adm-in" value={ed.number} onChange={(e) => setF("number", e.target.value)} /></F>
              <F label="Data"><input className="adm-in" type="date" value={String(ed.edition_date).slice(0, 10)} onChange={(e) => setF("edition_date", e.target.value)} /></F>
            </div>
            <F label={"A descoberta (uma frase)"} hint={isL ? "Aparece num bloco de destaque no topo do e-mail, no arquivo e no Google. Vazio = usa a linha fina." : "Resumo em uma frase: aparece no arquivo, no pré-cabeçalho do e-mail e no Google."}><textarea style={{ minHeight: 70 }} value={c.pontoCego} onChange={(e) => upd((x) => { x.pontoCego = e.target.value; })} /></F>
            <F label="Assunto do e-mail" hint={isL ? "Vazio = usa o título." : "Vazio = usa o título do Ponto Cego."}><input className="adm-in" value={ed.subject} onChange={(e) => setF("subject", e.target.value)} /></F>
            <F label="Minutos de leitura" hint={`Automático pelo texto: ${estimateReadMin(derived)}. Deixe vazio para usar.`}><input className="adm-in" type="number" min="1" placeholder={String(estimateReadMin(derived))} value={c.readMin} onChange={(e) => upd((x) => { x.readMin = e.target.value; })} /></F>
            <F label="Categoria principal da edição"><div className="adm-chk">{temas.map((t) => (
              <label key={t.id}><input type="radio" name="categoria-principal" checked={c.tags[0] === t.id} onChange={() => upd((x) => { x.tags = [t.id]; })} />{t.nome}</label>
            ))}</div></F>
            <label className="adm-chk" style={{ marginBottom: 14 }}><label><input type="checkbox" checked={ed.is_pilot} onChange={(e) => setF("is_pilot", e.target.checked)} />Edição piloto (mostra aviso no site)</label></label>
            {faltando.length > 0 && <div className="admin-alert" style={{ fontSize: ".8rem" }}><b>Falta para poder enviar:</b><ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{faltando.map((f) => <li key={f}>{f}</li>)}</ul></div>}
            <div className="adm-actions" style={{ flexDirection: "column", alignItems: "stretch" }}>
              <button className="admin-btn" disabled={!!busy || locked} onClick={() => salvar(false)}>{busy === "save" ? "Salvando…" : "Salvar"}</button>
              <button className="admin-btn secondary" disabled={!!busy} onClick={preview}>{busy === "prev" ? "Gerando…" : "Pré-visualizar e-mail"}</button>
            </div>
          </section>

          <section className="adm-sec" style={{ marginBottom: 0 }}>
            <h2>Enviar</h2>
            <F label="Teste para"><input className="adm-in" type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} /></F>
            <button className="admin-btn secondary" style={{ width: "100%", marginBottom: 14 }} disabled={!!busy || locked} onClick={teste}>{busy === "test" ? "Enviando…" : "Enviar teste"}</button>
            <F label="Agendar para" hint="O cron roda 1x por dia (08h de Brasília): sai na primeira passada depois desse horário."><input className="adm-in" type="datetime-local" value={quando} onChange={(e) => setQuando(e.target.value)} /></F>
            <div className="adm-actions" style={{ flexDirection: "column", alignItems: "stretch" }}>
              <button className="admin-btn secondary" disabled={!!busy || locked || ed.status === "sent"} onClick={agendar}>{busy === "sched" ? "Agendando…" : "Agendar envio"}</button>
              {ed.status === "scheduled" && <button className="admin-btn secondary" disabled={!!busy} onClick={() => acao("unschedule")}>Cancelar agendamento</button>}
              <button className="admin-btn" disabled={!!busy || locked} onClick={enviarAgora}>{busy === "send" ? "Enviando…" : ed.status === "sent" ? "Reenviar agora" : `Enviar agora (${activeCount})`}</button>
            </div>
            {ed.id && (
              <div className="adm-actions" style={{ flexDirection: "column", alignItems: "stretch", marginTop: 14 }}>
                {ed.published
                  ? <button className="admin-btn secondary" disabled={!!busy} onClick={() => acao("unpublish", "Tirar esta edição do site?")}>Tirar do site</button>
                  : <button className="admin-btn secondary" disabled={!!busy} onClick={() => acao("publish")}>Publicar no site (sem enviar)</button>}
                {ed.published && <a className="admin-btn secondary" style={{ textAlign: "center" }} href={`/edicoes/${ed.number}`} target="_blank" rel="noreferrer">Ver no site</a>}
              </div>
            )}
          </section>
        </div>
      </div>

      {html && (
        <div className="adm-modal" onClick={() => setHtml(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            <header><strong>Pré-visualização do e-mail</strong><button className="admin-btn secondary sm" onClick={() => setHtml(null)}>Fechar</button></header>
            <iframe title="Pré-visualização" srcDoc={html} sandbox="" />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
