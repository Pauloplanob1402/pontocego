import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { requireAdmin } from '../../lib/supabase/requireAdmin';
import { createAdminClient } from '../../lib/supabase/adminClient';
import { createClient } from '../../lib/supabase/browserClient';

export async function getServerSideProps(context) {
  const adminResult = await requireAdmin(context);
  if (adminResult.redirect) return adminResult;

  const admin = createAdminClient();
  const { data: admins } = await admin
    .from('profiles')
    .select('id, nome, email')
    .eq('role', 'admin')
    .order('nome', { ascending: true });

  return { props: { adminUser: adminResult.props.adminUser, admins: admins || [] } };
}

export default function AdministradoresPage({ adminUser, admins }) {
  const [msg, setMsg] = useState({});
  const [sending, setSending] = useState('');

  async function enviar(email) {
    setSending(email);
    setMsg((m) => ({ ...m, [email]: '' }));
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      const res = await fetch('/api/admin/send-password-link', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${data?.session?.access_token || ''}` },
        body: JSON.stringify({ email }),
      });
      const json = await res.json().catch(() => ({}));
      setMsg((m) => ({ ...m, [email]: res.ok ? 'E-mail enviado!' : json.error || 'Erro ao enviar.' }));
    } catch {
      setMsg((m) => ({ ...m, [email]: 'Erro ao enviar.' }));
    }
    setSending('');
  }

  return (
    <AdminLayout title="Administradores" adminUser={adminUser}>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>Senha</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id}>
                <td className="strong">{a.nome || '—'}</td>
                <td>{a.email}</td>
                <td>
                  <button className="admin-btn secondary" disabled={sending === a.email} onClick={() => enviar(a.email)}>
                    {sending === a.email ? 'Enviando…' : 'Enviar link de nova senha'}
                  </button>
                  {msg[a.email] && <span style={{ marginLeft: 10, fontSize: '.85rem' }}>{msg[a.email]}</span>}
                </td>
              </tr>
            ))}
            {admins.length === 0 && (
              <tr>
                <td colSpan={3}>Nenhum administrador.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
