import AdminLayout from "../../components/AdminLayout";
import { requireAdmin } from "../../lib/supabase/requireAdmin";
import { createAdminClient } from "../../lib/supabase/adminClient";

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  const { data, error } = await createAdminClient().from("newsletter_referrals")
    .select("*")
    .order("created_at", { ascending: false }).limit(300);
  return { props: { adminUser: auth.props.adminUser, rows: data || [], semTabela: !!error } };
}

const STATUS = { pending: ["Enviando", "warn"], sent: ["Convite enviado", ""], converted: ["Entrou na lista", "ok"], failed: ["Falhou", "bad"] };
const fmt = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function Indicacoes({ adminUser, rows, semTabela }) {
  const enviadas = rows.filter((r) => r.status === "sent" || r.status === "converted").length;
  const convertidas = rows.filter((r) => r.status === "converted").length;
  const taxa = enviadas ? Math.round((convertidas / enviadas) * 100) : 0;

  // Quem mais indica (Joe Girard: são os seus melhores vendedores; vale agradecer pessoalmente).
  const por = new Map();
  rows.forEach((r) => {
    const x = por.get(r.referrer_email) || { nome: r.referrer_nome || r.referrer_email, email: r.referrer_email, total: 0, conv: 0 };
    x.total += 1; if (r.status === "converted") x.conv += 1; por.set(r.referrer_email, x);
  });
  const ranking = [...por.values()].sort((a, b) => b.conv - a.conv || b.total - a.total).slice(0, 5);

  return (
    <AdminLayout title="Indicações" adminUser={adminUser}>
      {semTabela && <div className="admin-alert error">A tabela de indicações ainda não existe. No Supabase, abra o SQL Editor e rode o arquivo <b>supabase/migration_003_referrals.sql</b>.</div>}
      <div className="admin-stats">
        <div className="admin-stat"><b>{rows.length}</b><span>Indicações</span></div>
        <div className="admin-stat"><b>{enviadas}</b><span>Convites enviados</span></div>
        <div className="admin-stat"><b>{convertidas}</b><span>Entraram na lista</span></div>
        <div className="admin-stat"><b>{taxa}%</b><span>Taxa de conversão</span></div>
      </div>

      {ranking.length > 0 && (
        <div className="admin-panel">
          <h2>Quem mais indica</h2>
          {ranking.map((r) => <div key={r.email} style={{ padding: "7px 0", borderTop: "1px solid var(--rule)" }}><b>{r.nome}</b> <span className="muted">({r.email})</span>: {r.total} indicações, {r.conv} entraram na lista</div>)}
        </div>
      )}

      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Data</th><th>Quem indicou</th><th>Indicado</th><th>Status</th><th>Entrou na lista em</th></tr></thead>
        <tbody>
          {rows.map((r) => { const [rot, cls] = STATUS[r.status] || [r.status, ""]; return (
            <tr key={r.id}>
              <td>{fmt(r.created_at)}</td>
              <td className="strong">{r.referrer_nome || "—"} <span className="muted" style={{ fontWeight: 400 }}>({r.referrer_email})</span></td>
              <td>{r.friend_nome} ({r.friend_email})</td>
              <td><span className={`adm-badge ${cls}`}>{r.status === "failed" && String(r.error_message || "").startsWith("Não enviado") ? "Não enviado" : rot}</span>{r.opted_out_at && <div style={{ fontSize: ".78rem", marginTop: 4 }}>Pediu para não receber mais ({fmt(r.opted_out_at)})</div>}{r.status === "failed" && r.error_message && <div style={{ fontSize: ".78rem", color: "#9b1c1c", marginTop: 4, maxWidth: 360 }}>{r.error_message}</div>}</td>
              <td>{fmt(r.converted_at)}</td>
            </tr>); })}
          {rows.length === 0 && <tr><td colSpan={5}>Nenhuma indicação ainda.</td></tr>}
        </tbody>
      </table></div>
    </AdminLayout>
  );
}
