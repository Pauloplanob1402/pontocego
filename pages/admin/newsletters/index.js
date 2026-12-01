import Link from 'next/link';
import AdminLayout from '../../../components/AdminLayout';
import { requireAdmin } from '../../../lib/supabase/requireAdmin';
import { createAdminClient } from '../../../lib/supabase/adminClient';
import { newsletterStatusLabel } from '../../../lib/statusLabels';

export async function getServerSideProps(context) {
  const adminResult = await requireAdmin(context);
  if (adminResult.redirect) return adminResult;

  const admin = createAdminClient();
  const { data: newsletters } = await admin
    .from('newsletters')
    .select('id, title, subject, status, scheduled_at, sent_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(100);

  // Quais edições foram criadas no editor por seções (abrem em outra tela).
  const estruturadas = new Set();
  try {
    const { data: rows, error } = await admin.from('newsletters').select('id, content_json').not('content_json', 'is', null).limit(200);
    if (!error) (rows || []).forEach((r) => estruturadas.add(r.id));
  } catch {
    // coluna ainda não existe: tudo abre no editor livre
  }

  return {
    props: {
      adminUser: adminResult.props.adminUser,
      newsletters: (newsletters || []).map((n) => ({ ...n, estruturada: estruturadas.has(n.id) })),
    },
  };
}

const STATUS_BADGE = { draft: 'neutral', scheduled: 'warn', sending: 'warn', sent: 'ok', failed: 'bad' };

export default function NewslettersIndexPage({ adminUser, newsletters }) {
  return (
    <AdminLayout title="Newsletters" adminUser={adminUser}>
      <div style={{ marginBottom: 20 }}>
        <Link href="/admin/newsletters/secoes" className="admin-btn">
          + Nova edição (5 seções)
        </Link>{' '}
        <Link href="/admin/newsletters/nova" className="admin-btn secondary">
          + Texto livre
        </Link>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Status</th>
              <th>Agendada / enviada</th>
              <th>Atualizada</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {newsletters.map((n) => (
              <tr key={n.id}>
                <td className="strong">{n.title}</td>
                <td>
                  <span className={`badge ${STATUS_BADGE[n.status] || 'neutral'}`}>{newsletterStatusLabel(n.status)}</span>
                </td>
                <td>
                  {n.sent_at
                    ? new Date(n.sent_at).toLocaleString('pt-BR')
                    : n.scheduled_at
                    ? new Date(n.scheduled_at).toLocaleString('pt-BR')
                    : '—'}
                </td>
                <td>{new Date(n.updated_at).toLocaleString('pt-BR')}</td>
                <td>
                  <Link href={`/admin/newsletters/${n.estruturada ? 'secoes' : 'nova'}?id=${n.id}`}>Abrir</Link>
                </td>
              </tr>
            ))}
            {newsletters.length === 0 && (
              <tr>
                <td colSpan={5}>Nenhuma newsletter criada ainda.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
