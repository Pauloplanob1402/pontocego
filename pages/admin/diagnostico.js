import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { requireAdmin } from "../../lib/supabase/requireAdmin";
import { adminFetch } from "../../lib/adminFetch";

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  return { props: { adminUser: auth.props.adminUser, meuEmail: auth.props.adminUser?.email || "" } };
}

const COR = { ok: "ok", aviso: "blue", erro: "bad" };
const ROTULO = { ok: "OK", aviso: "Atenção", erro: "Corrigir" };

export default function Diagnostico({ adminUser, meuEmail }) {
  const [to, setTo] = useState(meuEmail);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function rodar(enviar) {
    setBusy(true); setMsg("");
    const { ok, json } = await adminFetch("/api/admin/email-check", enviar ? { sendTo: to } : {});
    setBusy(false);
    if (!ok) return setMsg(json.error || "Falhou.");
    setRes(json);
  }

  return (
    <AdminLayout title="Diagnóstico do e-mail" adminUser={adminUser}>
      <div className="admin-panel">
        <p style={{ marginTop: 0 }}>Confere as variáveis da Vercel, a chave da Sender, o grupo e o DNS do domínio, e mostra o que falta para os e-mails saírem. Nenhuma chave é exibida.</p>
        <button className="admin-btn" disabled={busy} onClick={() => rodar(false)}>{busy ? "Verificando…" : "Verificar configuração"}</button>
        <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input className="adm-in" style={{ maxWidth: 320 }} value={to} onChange={(e) => setTo(e.target.value)} placeholder="e-mail para receber o teste" />
          <button className="admin-btn secondary" disabled={busy || !to} onClick={() => rodar(true)}>Verificar e enviar e-mail de teste</button>
        </div>
        {msg && <p style={{ color: "#9b1c1c" }}>{msg}</p>}
      </div>
      {res && (
        <div className="admin-panel">
          <h2>Resultado (provedor: {res.mode}, domínio: {res.domain})</h2>
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>Item</th><th>Situação</th><th>Detalhe e o que fazer</th></tr></thead>
            <tbody>{res.checks.map((c, i) => (
              <tr key={i}>
                <td className="strong">{c.nome}</td>
                <td><span className={`adm-badge ${COR[c.status]}`}>{ROTULO[c.status]}</span></td>
                <td style={{ wordBreak: "break-word" }}>{c.detalhe}{c.como && <div style={{ marginTop: 4, fontWeight: 600 }}>→ {c.como}</div>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
    </AdminLayout>
  );
}
