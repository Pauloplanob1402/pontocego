import AdminLayout from "../../components/AdminLayout";
import { requireAdmin } from "../../lib/supabase/requireAdmin";
import { createAdminClient } from "../../lib/supabase/adminClient";

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  const admin = createAdminClient();
  const { data: envios } = await admin.from("edition_sends").select("id, status, recipient_count, campaign_id, error_message, created_at, edition_id, editions(number, subject)").order("created_at", { ascending: false }).limit(100);
  const { data: fb } = await admin.from("edition_feedback").select("edition_id, rating");
  const votos = {};
  (fb || []).forEach((v) => { votos[v.edition_id] = votos[v.edition_id] || { excelente: 0, boa: 0, pode_melhorar: 0 }; votos[v.edition_id][v.rating] += 1; });
  return { props: { adminUser: auth.props.adminUser, envios: envios || [], votos } };
}

const fmt = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function Envios({ adminUser, envios, votos }) {
  return (
    <AdminLayout title="Envios" adminUser={adminUser}>
      <p style={{ fontSize: ".9rem", marginTop: 0 }}>Aberturas e cliques ficam no painel do provedor (Sender: Campaigns / Brevo: Campanhas). Aqui você vê cada disparo e a enquete de 1 clique do fim do e-mail.</p>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Edição</th><th>Resultado</th><th>Destinatários</th><th>Campanha</th><th>Enquete</th><th>Quando</th></tr></thead>
        <tbody>
          {envios.map((e) => { const v = votos[e.edition_id]; return (
            <tr key={e.id}>
              <td className="strong">nº {e.editions?.number} · {e.editions?.subject}</td>
              <td>{e.status === "sent" ? <span className="adm-badge ok">Enviada</span> : <span className="adm-badge bad" title={e.error_message || ""}>Falhou</span>}{e.error_message && <div style={{ fontSize: ".78rem", color: "#9b1c1c", marginTop: 4, maxWidth: 360 }}>{e.error_message}</div>}</td>
              <td>{e.recipient_count ?? "—"}</td><td>{e.campaign_id || "—"}</td>
              <td>{v ? `${v.excelente} excelente · ${v.boa} boa · ${v.pode_melhorar} pode melhorar` : "—"}</td><td>{fmt(e.created_at)}</td>
            </tr>); })}
          {envios.length === 0 && <tr><td colSpan={6}>Nenhum envio ainda.</td></tr>}
        </tbody>
      </table></div>
    </AdminLayout>
  );
}
