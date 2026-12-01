import AdminLayout from '../../components/AdminLayout';
import { requireAdmin } from '../../lib/supabase/requireAdmin';
import { createAdminClient } from '../../lib/supabase/adminClient';

export async function getServerSideProps(context) {
  const adminResult = await requireAdmin(context);
  if (adminResult.redirect) return adminResult;

  const admin = createAdminClient();

  const [{ count: assinantesAtivos }, { count: novos7 }, ultimaNewsletter, proximoEnvio, enviosStats] = await Promise.all([
    admin.from('newsletter_subscribers').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    admin
      .from('newsletter_subscribers')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
    admin.from('newsletters').select('id, title, sent_at, status').eq('status', 'sent').order('sent_at', { ascending: false }).limit(1).maybeSingle(),
    admin.from('newsletters').select('id, title, scheduled_at').eq('status', 'scheduled').order('scheduled_at', { ascending: true }).limit(1).maybeSingle(),
    admin.from('newsletter_sends').select('status'),
  ]);

  const enviados = (enviosStats.data || []).filter((s) => s.status === 'sent').length;
  const comErro = (enviosStats.data || []).filter((s) => s.status === 'failed').length;

  return {
    props: {
      adminUser: adminResult.props.adminUser,
      stats: {
        assinantesAtivos: assinantesAtivos || 0,
        novos7: novos7 || 0,
        ultimaNewsletter: ultimaNewsletter.data || null,
        proximoEnvio: proximoEnvio.data || null,
        enviados,
        comErro,
      },
    },
  };
}

export default function AdminDashboard({ adminUser, stats }) {
  return (
    <AdminLayout title="Início" adminUser={adminUser}>
      <div className="admin-grid">
        <div className="admin-card">
          <span className="label">Assinantes ativos</span>
          <span className="value">{stats.assinantesAtivos}</span>
        </div>
        <div className="admin-card">
          <span className="label">Novos nos últimos 7 dias</span>
          <span className="value">{stats.novos7}</span>
        </div>
        <div className="admin-card">
          <span className="label">E-mails enviados</span>
          <span className="value">{stats.enviados}</span>
        </div>
        <div className="admin-card">
          <span className="label">E-mails com erro</span>
          <span className="value">{stats.comErro}</span>
        </div>
      </div>

      <div className="admin-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="admin-card">
          <span className="label">Newsletter mais recente</span>
          <span className="value" style={{ fontSize: '1.1rem' }}>
            {stats.ultimaNewsletter?.title || '—'}
          </span>
          {stats.ultimaNewsletter?.sent_at && (
            <div className="sub">Enviada em {new Date(stats.ultimaNewsletter.sent_at).toLocaleString('pt-BR')}</div>
          )}
        </div>
        <div className="admin-card">
          <span className="label">Próximo envio agendado</span>
          <span className="value" style={{ fontSize: '1.1rem' }}>
            {stats.proximoEnvio?.title || '—'}
          </span>
          {stats.proximoEnvio?.scheduled_at && (
            <div className="sub">{new Date(stats.proximoEnvio.scheduled_at).toLocaleString('pt-BR')}</div>
          )}
        </div>
      </div>

    </AdminLayout>
  );
}
