// Cadastro de leitores do Ponto Cego (formulário do site).
// 1) valida o e-mail e o campo-isca anti-robô;
// 2) grava/reativa o leitor no Supabase (fonte da verdade da lista);
// 3) tenta pôr o contato na lista do Brevo e mandar o e-mail de boas-vindas.
// Falhas no Brevo/boas-vindas NÃO derrubam o cadastro: o envio da newsletter
// sincroniza a lista com o Supabase antes de disparar (ver lib/newsletter/dispatch.js).
import { createAdminClient } from '../../lib/supabase/adminClient';
import { emailProvider } from '../../lib/email/provider';
import { buildWelcomeEmailHtml } from '../../lib/newsletter/emailTemplate';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Método não permitido.' });
  }

  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  if (body.website) return res.status(200).json({ ok: true }); // campo-isca: robôs preenchem, pessoas não

  const email = String(body.email || '').trim().toLowerCase();
  const nome = String(body.nome || '').trim().slice(0, 120) || null;
  if (email.length > 254 || !EMAIL.test(email)) {
    return res.status(400).json({ ok: false, error: 'email_invalido' });
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  try {
    const { data: existing } = await admin
      .from('newsletter_subscribers')
      .select('id, status, nome')
      .eq('email', email)
      .maybeSingle();

    let isNew = false;
    if (existing) {
      await admin
        .from('newsletter_subscribers')
        .update({ status: 'active', receive_newsletter: true, nome: existing.nome || nome, updated_at: nowIso })
        .eq('id', existing.id);
      isNew = existing.status !== 'active';
    } else {
      const { error } = await admin
        .from('newsletter_subscribers')
        .insert({ email, nome, status: 'active', receive_newsletter: true, source: 'site' });
      if (error) throw new Error(error.message);
      isNew = true;
    }

    try {
      await emailProvider.upsertContact({ email, nome: nome || existing?.nome || '' });
    } catch (err) {
      console.error('Brevo: falha ao cadastrar contato:', err.message);
    }

    if (isNew) {
      try {
        await emailProvider.sendWelcome({ toEmail: email, htmlContent: buildWelcomeEmailHtml({ nome }) });
      } catch (err) {
        console.error('Brevo: falha ao enviar boas-vindas:', err.message);
      }
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Erro no cadastro:', err.message);
    return res.status(500).json({ ok: false, error: 'falha_no_cadastro' });
  }
}

function safeJson(t) {
  try {
    return JSON.parse(t);
  } catch {
    return {};
  }
}
