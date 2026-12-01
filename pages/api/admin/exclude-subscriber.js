// Painel (Assinantes): "Remover" um assinante = ele não receberá mais nenhum
// e-mail nosso. Usa o mesmo caminho do link "descadastrar" dos e-mails: status
// 'unsubscribed' + receive_newsletter=false + remoção do provedor de e-mail. O registro
// fica guardado (como prova de que pediu para não receber), mas some da lista principal.
import { requireAdminApi } from '../../../lib/supabase/requireAdminApi';
import { createAdminClient } from '../../../lib/supabase/adminClient';
import { emailProvider } from '../../../lib/email/provider';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  const auth = await requireAdminApi(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const { id } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Assinante não informado.' });

  const admin = createAdminClient();
  const { data: sub, error } = await admin
    .from('newsletter_subscribers')
    .select('id, email, status')
    .eq('id', id)
    .maybeSingle();
  if (error || !sub) return res.status(404).json({ error: 'Assinante não encontrado.' });

  const { error: updError } = await admin
    .from('newsletter_subscribers')
    .update({ status: 'unsubscribed', receive_newsletter: false, updated_at: new Date().toISOString() })
    .eq('id', sub.id);
  if (updError) return res.status(500).json({ error: 'Não foi possível excluir: ' + updError.message });

  let warning = null;
  try {
    await emailProvider.removeContact(sub.email);
  } catch (err) {
    console.error('Exclusão manual: falha ao remover contato do provedor de e-mail:', err.message);
    warning = 'Excluído do site, mas não consegui removê-lo da lista do provedor de e-mail. Remova-o por lá também.';
  }

  return res.status(200).json({ ok: true, status: 'unsubscribed', warning });
}
