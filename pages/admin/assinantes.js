import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { createClient } from '../../lib/supabase/browserClient';
import { requireAdmin } from '../../lib/supabase/requireAdmin';
import { createAdminClient } from '../../lib/supabase/adminClient';
import { subscriberStatusLabel } from '../../lib/statusLabels';

export async function getServerSideProps(context) {
  const adminResult = await requireAdmin(context);
  if (adminResult.redirect) return adminResult;

  const admin = createAdminClient();
  const { data: assinantes } = await admin
    .from('newsletter_subscribers')
    .select('id, email, nome, status, created_at')
    .order('created_at', { ascending: false })
    .limit(200);

  return {
    props: {
      adminUser: adminResult.props.adminUser,
      assinantes: assinantes || [],
    },
  };
}

export default function AssinantesPage({ adminUser, assinantes }) {
  const [ativados, setAtivados] = useState({}); // id -> true depois de ativar à mão
  const [excluidos, setExcluidos] = useState({}); // id -> true depois de excluir (não enviar mais)
  const [filtro, setFiltro] = useState('todos');
  const [busyId, setBusyId] = useState('');
  const [aviso, setAviso] = useState(null);

  async function excluir(a) {
    if (!window.confirm(`REMOVER ${a.nome || a.email}?\n\nEssa pessoa NÃO receberá mais nenhuma edição e sai da lista. Use quando ela pedir para não enviarmos mais.`)) return;
    setBusyId(a.id);
    setAviso(null);
    try {
      const { data } = await createClient().auth.getSession();
      const res = await fetch('/api/admin/exclude-subscriber', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${data?.session?.access_token || ''}` },
        body: JSON.stringify({ id: a.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAviso({ type: 'error', text: json.error || 'Erro ao excluir.' });
      } else {
        setExcluidos((m) => ({ ...m, [a.id]: true }));
        setAviso({ type: json.warning ? 'error' : 'success', text: json.warning || `${a.nome || a.email} não receberá mais e-mails.` });
      }
    } catch {
      setAviso({ type: 'error', text: 'Erro de conexão.' });
    }
    setBusyId('');
  }

  const statusDe = (a) => (excluidos[a.id] ? 'unsubscribed' : ativados[a.id] ? 'active' : a.status);
  const visiveis = assinantes.filter((a) => {
    const st = statusDe(a);
    if (filtro === 'todos') return st !== 'unsubscribed';
    return st === filtro;
  });

  return (
    <AdminLayout title="Assinantes" adminUser={adminUser}>
      {aviso && <div className={`admin-alert ${aviso.type}`}>{aviso.text}</div>}
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <label htmlFor="filtro-assinantes" style={{ fontFamily: 'var(--mono)', fontSize: '.72rem', textTransform: 'uppercase', color: 'var(--dim)' }}>
          Mostrar
        </label>
        <select id="filtro-assinantes" value={filtro} onChange={(e) => setFiltro(e.target.value)} style={{ padding: '9px 12px', border: '1px solid var(--line)', background: '#fff' }}>
          <option value="todos">Todos (sem descadastrados)</option>
          <option value="pending">Só pendentes</option>
          <option value="active">Só ativos</option>
          <option value="unsubscribed">Descadastrados / excluídos</option>
        </select>
        <span style={{ fontFamily: 'var(--mono)', fontSize: '.72rem', color: 'var(--dim)' }}>{visiveis.length} na lista</span>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>Status</th>
              <th>Desde</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((a) => {
              const status = statusDe(a);
              return (
                <tr key={a.id}>
                  <td className="strong">{a.nome || '—'}</td>
                  <td className="wrap-ok">{a.email}</td>
                  <td>
                    <span className={`badge ${status === 'active' ? 'ok' : 'neutral'}`}>{subscriberStatusLabel(status)}</span>
                  </td>
                  <td>{new Date(a.created_at).toLocaleDateString('pt-BR')}</td>
                  <td>
                    {status !== 'unsubscribed' && (
                      <div className="row-actions">
                        <button type="button" className="admin-btn secondary outline-danger" disabled={busyId === a.id} onClick={() => excluir(a)}>
                          Remover
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {visiveis.length === 0 && (
              <tr>
                <td colSpan={5}>Nenhum leitor nesta lista.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </AdminLayout>
  );
}
