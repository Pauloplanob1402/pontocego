import { useMemo, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "../../components/AdminLayout";
import { requireAdmin } from "../../lib/supabase/requireAdmin";
import { createAdminClient } from "../../lib/supabase/adminClient";
import { adminFetch } from "../../lib/adminFetch";
import { createClient } from "../../lib/supabase/browserClient";

const LIMITE = 3000;

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  const { data, count } = await createAdminClient().from("subscribers")
    .select("id, email, nome, status, source, created_at, confirmed_at", { count: "exact" }).order("created_at", { ascending: false }).limit(LIMITE);
  return { props: { adminUser: auth.props.adminUser, rows: data || [], total: count || 0 } };
}

const ROTULO = { active: ["Ativo", "ok"], pending: ["Aguardando confirmação", "warn"], unsubscribed: ["Cancelou", ""], bounced: ["Erro / spam", "bad"] };
const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "—");

export default function Assinantes({ adminUser, rows, total }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [msg, setMsg] = useState(null);
  const [novo, setNovo] = useState({ email: "", nome: "" });
  const [busy, setBusy] = useState("");
  const [edit, setEdit] = useState({ id: "", nome: "" }); // edição de nome em linha

  const lista = useMemo(() => rows.filter((r) => (filtro === "todos" || r.status === filtro) && (!busca || (r.email + " " + (r.nome || "")).toLowerCase().includes(busca.toLowerCase()))), [rows, busca, filtro]);

  async function acao(action, r, confirmar) {
    if (confirmar && !window.confirm(confirmar)) return;
    setBusy(r.id); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/subscriber-action", { action, id: r.id });
    setBusy("");
    if (!ok) return setMsg({ erro: true, t: json.error || "Não foi possível." });
    router.replace(router.asPath);
  }
  async function salvarNome(r) {
    setBusy(r.id); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/subscriber-action", { action: "rename", id: r.id, nome: edit.nome });
    setBusy("");
    if (!ok) return setMsg({ erro: true, t: json.error || "Não foi possível salvar o nome." });
    setEdit({ id: "", nome: "" }); setMsg({ t: "Nome atualizado." }); router.replace(router.asPath);
  }
  async function adicionar(e) {
    e.preventDefault(); setBusy("add"); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/subscriber-action", { action: "add", ...novo });
    setBusy("");
    if (!ok) return setMsg({ erro: true, t: json.error || "Não foi possível adicionar." });
    setNovo({ email: "", nome: "" }); setMsg({ t: "Leitor adicionado." }); router.replace(router.asPath);
  }
  async function exportar() {
    const { data } = await createClient().auth.getSession();
    const res = await fetch("/api/admin/subscribers-export", { headers: { authorization: `Bearer ${data?.session?.access_token || ""}` } });
    if (!res.ok) return setMsg({ erro: true, t: "Não foi possível exportar." });
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a"); a.href = url; a.download = "leitores-ponto-cego.csv"; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <AdminLayout title="Leitores" adminUser={adminUser} actions={<button className="admin-btn secondary" onClick={exportar}>Baixar CSV</button>}>
      {msg && <div className={`admin-alert ${msg.erro ? "error" : "ok"}`}>{msg.t}</div>}
      <div className="admin-panel">
        <h2>Adicionar leitor</h2>
        <p style={{ fontSize: ".85rem", marginTop: 0 }}>Só adicione quem pediu para receber (LGPD). O leitor entra direto como ativo, sem e-mail de confirmação.</p>
        <form onSubmit={adicionar} className="admin-toolbar">
          <input type="email" required placeholder="e-mail" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} style={{ minWidth: 240 }} />
          <input required placeholder="nome do leitor" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
          <button className="admin-btn" disabled={busy === "add"}>{busy === "add" ? "Adicionando…" : "Adicionar"}</button>
        </form>
      </div>
      <div className="admin-toolbar">
        <input placeholder="Buscar por e-mail ou nome" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ minWidth: 260 }} />
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="todos">Todos</option><option value="active">Ativos</option><option value="pending">Aguardando confirmação</option><option value="unsubscribed">Cancelaram</option><option value="bounced">Erro / spam</option>
        </select>
        <span style={{ fontSize: ".85rem" }}>{lista.length} de {total}{total > LIMITE ? ` (mostrando os ${LIMITE} mais recentes; use o CSV para ver todos)` : ""}</span>
      </div>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>E-mail</th><th>Nome</th><th>Situação</th><th>Origem</th><th>Cadastro</th><th>Ações</th></tr></thead>
        <tbody>
          {lista.map((r) => { const [t, c] = ROTULO[r.status] || [r.status, ""]; return (
            <tr key={r.id}>
              <td className="strong">{r.email}</td><td>{edit.id === r.id
                ? <span className="adm-actions"><input autoFocus value={edit.nome} onChange={(e) => setEdit({ ...edit, nome: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") salvarNome(r); if (e.key === "Escape") setEdit({ id: "", nome: "" }); }} style={{ minWidth: 140 }} /><button className="admin-btn sm" disabled={busy === r.id} onClick={() => salvarNome(r)}>Salvar</button><button className="admin-btn secondary sm" onClick={() => setEdit({ id: "", nome: "" })}>Cancelar</button></span>
                : (r.nome || <span style={{ opacity: .6 }}>sem nome (saudação: “leitor”)</span>)}</td><td><span className={`adm-badge ${c}`}>{t}</span></td><td>{r.source || "—"}</td><td>{fmt(r.created_at)}</td>
              <td><div className="adm-actions">
                <button className="admin-btn secondary sm" disabled={busy === r.id} onClick={() => setEdit({ id: r.id, nome: r.nome || "" })}>Editar nome</button>
                {r.status === "active" && <button className="admin-btn secondary sm" disabled={busy === r.id} onClick={() => acao("exclude", r, `Cancelar a inscrição de ${r.email}?`)}>Cancelar</button>}
                {(r.status === "unsubscribed" || r.status === "pending") && <button className="admin-btn secondary sm" disabled={busy === r.id} onClick={() => acao("activate", r, `Ativar ${r.email} sem pedir confirmação? Só faça isso se a pessoa pediu para receber.`)}>Ativar</button>}
                <button className="admin-btn danger sm" disabled={busy === r.id} onClick={() => acao("delete", r, `Apagar ${r.email} de vez? Isso não pode ser desfeito.`)}>Apagar</button>
              </div></td>
            </tr>); })}
          {lista.length === 0 && <tr><td colSpan={6}>Nenhum leitor encontrado.</td></tr>}
        </tbody>
      </table></div>
    </AdminLayout>
  );
}
