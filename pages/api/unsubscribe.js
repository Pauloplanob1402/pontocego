// Link de descadastro presente em toda newsletter (obrigatório por LGPD).
// Aceita ?id=<newsletter_subscribers.id> (link canônico) ou ?email=... como
// fallback simples. GET para funcionar como link direto no e-mail.
import { createAdminClient } from '../../lib/supabase/adminClient';
import { emailProvider } from '../../lib/email/provider';

export default async function handler(req, res) {
  const { id, email } = req.query;
  if (!id && !email) return res.status(400).send('Link de descadastro inválido.');

  const admin = createAdminClient();

  let query = admin.from('newsletter_subscribers').update({ status: 'unsubscribed', receive_newsletter: false, updated_at: new Date().toISOString() });
  query = id ? query.eq('id', id) : query.eq('email', email);

  const { data, error } = await query.select('email').maybeSingle();

  if (!error && data?.email) {
    try {
      await emailProvider.removeContact(data.email);
    } catch (err) {
      console.error('Falha ao remover contato da Brevo no descadastro:', err.message);
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Inscrição cancelada</title></head>
  <body style="font-family:Georgia,serif; background:#F9F7F2; color:#141413; padding:60px 20px; text-align:center;">
    <h1 style="font-size:1.6rem; font-weight:700;">Inscrição cancelada</h1>
    <p style="font-family:Arial,sans-serif; color:#57554E;">Você não vai mais receber o Ponto Cego. Se foi engano, é só assinar de novo no site.</p>
    <p style="font-family:Arial,sans-serif;"><a href="${process.env.APP_URL || '/'}" style="color:#1E3A5F;">Voltar ao site</a></p>
  </body></html>`);
}
