// Cadastro gratuito na newsletter: grava em newsletter_subscribers (Supabase) e
// espelha o contato no Brevo. Envia um e-mail de boas-vindas (falha nele não
// impede o cadastro).
import { createAdminClient } from '../../lib/supabase/adminClient';
import { emailProvider } from '../../lib/email/provider';
import { buildWelcomeEmailHtml } from '../../lib/newsletter/emailTemplate';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  const { email, nome, website } = req.body || {};
  // Campo-isca: robôs preenchem, pessoas não. Responde "ok" sem fazer nada.
  if (website) return res.status(200).json({ ok: true });

  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanNome = String(nome || '').trim().slice(0, 80);
  if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) {
    return res.status(400).json({ error: 'Informe um e-mail válido.' });
  }

  try {
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from('newsletter_subscribers')
      .select('id, status')
      .eq('email', cleanEmail)
      .maybeSingle();

    const wasActive = existing?.status === 'active';
    if (existing) {
      await admin
        .from('newsletter_subscribers')
        .update({ nome: cleanNome || undefined, status: 'active', receive_newsletter: true, updated_at: new Date().toISOString() })
        .eq('id', existing.id);
    } else {
      const { error } = await admin
        .from('newsletter_subscribers')
        .insert({ email: cleanEmail, nome: cleanNome || null, status: 'active', receive_newsletter: true });
      if (error) throw error;
    }

    // Espelha no Brevo (a lista também é re-sincronizada antes de cada envio).
    try {
      await emailProvider.upsertContact({ email: cleanEmail, nome: cleanNome });
    } catch (err) {
      console.error('Brevo upsertContact falhou:', err.message);
    }

    if (!wasActive) {
      try {
        await emailProvider.sendWelcome({ toEmail: cleanEmail, htmlContent: buildWelcomeEmailHtml({ nome: cleanNome }) });
      } catch (err) {
        console.error('Falha ao enviar boas-vindas:', err.message);
      }
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Erro em /api/subscribe:', err.message);
    return res.status(502).json({ error: 'Não foi possível concluir agora. Tente novamente em instantes.' });
  }
}
