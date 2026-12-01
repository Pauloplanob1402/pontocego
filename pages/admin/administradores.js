import { useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "../../components/AdminLayout";
import { requireAdmin } from "../../lib/supabase/requireAdmin";
import { createAdminClient } from "../../lib/supabase/adminClient";
import { adminFetch } from "../../lib/adminFetch";

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  const { data } = await createAdminClient().from("profiles").select("id, nome, email").eq("role", "admin").order("nome", { ascending: true });
  return { props: { adminUser: auth.props.adminUser, admins: data || [] } };
}

export default function Administradores({ adminUser, admins }) {
  const router = useRouter();
  const [msg, setMsg] = useState({});
  const [sending, setSending] = useState("");
  const [novo, setNovo] = useState({ nome: "", email: "" });
  const [aviso, setAviso] = useState(null);
  const [adding, setAdding] = useState(false);

  async function enviar(email) {
    setSending(email); setMsg((m) => ({ ...m, [email]: "" }));
    const { ok, json } = await adminFetch("/api/admin/send-password-link", { email });
    setMsg((m) => ({ ...m, [email]: ok ? "E-mail enviado!" : json.error || "Erro ao enviar." }));
    setSending("");
  }
  async function adicionar(e) {
    e.preventDefault(); setAdding(true); setAviso(null);
    const { ok, json } = await adminFetch("/api/admin/add-admin", novo);
    setAdding(false);
    if (!ok) return setAviso({ erro: true, t: json.error || "Não foi possível adicionar." });
    setAviso({ t: json.aviso || "Administrador criado. Enviamos um e-mail para ele criar a senha." }); setNovo({ nome: "", email: "" }); router.replace(router.asPath);
  }

  return (
    <AdminLayout title="Administradores" adminUser={adminUser}>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Nome</th><th>E-mail</th><th>Senha</th></tr></thead>
        <tbody>
          {admins.map((a) => (
            <tr key={a.id}>
              <td className="strong">{a.nome || "—"}</td><td>{a.email}</td>
              <td><button className="admin-btn secondary sm" disabled={sending === a.email} onClick={() => enviar(a.email)}>{sending === a.email ? "Enviando…" : "Enviar link de nova senha"}</button>{msg[a.email] && <span style={{ marginLeft: 10, fontSize: ".85rem" }}>{msg[a.email]}</span>}</td>
            </tr>
          ))}
          {admins.length === 0 && <tr><td colSpan={3}>Nenhum administrador.</td></tr>}
        </tbody>
      </table></div>
      <div className="admin-panel" style={{ marginTop: 22 }}>
        <h2>Adicionar administrador</h2>
        <p style={{ fontSize: ".85rem", marginTop: 0 }}>A pessoa recebe um e-mail para criar a própria senha e passa a poder editar, enviar e agendar edições.</p>
        {aviso && <div className={`admin-alert ${aviso.erro ? "error" : "ok"}`}>{aviso.t}</div>}
        <form onSubmit={adicionar} className="admin-toolbar">
          <input required placeholder="nome" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
          <input required type="email" placeholder="e-mail" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} style={{ minWidth: 240 }} />
          <button className="admin-btn" disabled={adding}>{adding ? "Adicionando…" : "Adicionar"}</button>
        </form>
      </div>
    </AdminLayout>
  );
}
