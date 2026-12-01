import Link from "next/link";
import AdminLayout from "../../components/AdminLayout";
import { requireAdmin } from "../../lib/supabase/requireAdmin";
import { createAdminClient } from "../../lib/supabase/adminClient";

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  const admin = createAdminClient();
  const count = async (table, f) => { let q = admin.from(table).select("id", { count: "exact", head: true }); if (f) q = f(q); const { count: c } = await q; return c || 0; };
  const semana = new Date(Date.now() - 7 * 864e5).toISOString();
  const [ativos, pendentes, saiu, erro, novos, rascunhos, agendadas, enviadas] = await Promise.all([
    count("subscribers", (q) => q.eq("status", "active")), count("subscribers", (q) => q.eq("status", "pending")),
    count("subscribers", (q) => q.eq("status", "unsubscribed")), count("subscribers", (q) => q.eq("status", "bounced")),
    count("subscribers", (q) => q.eq("status", "active").gte("confirmed_at", semana)),
    count("editions", (q) => q.eq("status", "draft")), count("editions", (q) => q.eq("status", "scheduled")), count("editions", (q) => q.eq("status", "sent")),
  ]);
  const { data: proximas } = await admin.from("editions").select("number, subject, status, scheduled_at").in("status", ["scheduled", "draft"]).order("edition_date", { ascending: true }).limit(5);
  const { data: envios } = await admin.from("edition_sends").select("status, recipient_count, created_at, editions(number, subject)").order("created_at", { ascending: false }).limit(5);
  return { props: { adminUser: auth.props.adminUser, s: { ativos, pendentes, saiu, erro, novos, rascunhos, agendadas, enviadas }, proximas: proximas || [], envios: envios || [] } };
}

const fmt = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function AdminHome({ adminUser, s, proximas, envios }) {
  return (
    <AdminLayout title="Início" adminUser={adminUser} actions={<Link className="admin-btn" href="/admin/edicoes/nova">+ Nova edição</Link>}>
      <div className="admin-stats">
        <div className="admin-stat"><b>{s.ativos}</b><span>leitores ativos</span></div>
        <div className="admin-stat"><b>{s.novos}</b><span>novos nos últimos 7 dias</span></div>
        <div className="admin-stat"><b>{s.pendentes}</b><span>aguardando confirmar o e-mail</span></div>
        <div className="admin-stat"><b>{s.saiu}</b><span>cancelaram</span></div>
        <div className="admin-stat"><b>{s.erro}</b><span>e-mail com erro ou spam</span></div>
      </div>
      <div className="admin-stats">
        <div className="admin-stat"><b>{s.rascunhos}</b><span>rascunhos</span></div>
        <div className="admin-stat"><b>{s.agendadas}</b><span>agendadas</span></div>
        <div className="admin-stat"><b>{s.enviadas}</b><span>enviadas</span></div>
      </div>
      <div className="admin-panel">
        <h2>Próximas edições</h2>
        {proximas.length ? (
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nº</th><th>Título</th><th>Situação</th><th>Envio</th></tr></thead><tbody>
            {proximas.map((e) => <tr key={e.number}><td className="strong">{e.number}</td><td><Link href={`/admin/edicoes`}>{e.subject}</Link></td><td>{e.status === "scheduled" ? <span className="adm-badge blue">Agendada</span> : <span className="adm-badge">Rascunho</span>}</td><td>{fmt(e.scheduled_at)}</td></tr>)}
          </tbody></table></div>
        ) : <p>Nenhuma edição em andamento. <Link href="/admin/edicoes/nova">Escreva a próxima.</Link></p>}
      </div>
      <div className="admin-panel">
        <h2>Últimos envios</h2>
        {envios.length ? (
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Edição</th><th>Resultado</th><th>Destinatários</th><th>Quando</th></tr></thead><tbody>
            {envios.map((e, i) => <tr key={i}><td className="strong">nº {e.editions?.number} · {e.editions?.subject}</td><td>{e.status === "sent" ? <span className="adm-badge ok">Enviada</span> : <span className="adm-badge bad">Falhou</span>}</td><td>{e.recipient_count ?? "—"}</td><td>{fmt(e.created_at)}</td></tr>)}
          </tbody></table></div>
        ) : <p>Nenhum envio ainda.</p>}
      </div>
    </AdminLayout>
  );
}
