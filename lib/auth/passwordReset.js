// Envia ao administrador um e-mail com botão "Criar nova senha".
// Gera o link no servidor (Supabase admin.generateLink) e manda pelo mesmo
// provedor de e-mail do site (Brevo/Sender), sem depender do SMTP do Supabase.
// O link aponta para /admin/redefinir-senha, que valida o token e deixa a
// pessoa escolher a senha nova.
import { createAdminClient } from '../supabase/adminClient';
import { sendTransactional } from '../email/provider';

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function buildPasswordResetEmailHtml({ nome, link }) {
  const primeiroNome = (nome || '').trim().split(' ')[0];
  const saudacao = primeiroNome ? `Olá, ${escapeHtml(primeiroNome)}.` : 'Olá.';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Criar nova senha</title></head>
<body style="margin:0; padding:0; background:#fff7e0; font-family:Georgia, 'Times New Roman', serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff7e0;">
    <tr>
      <td align="center" style="padding:28px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%;">
          <tr>
            <td style="padding:0 4px 16px; border-bottom:3px solid #141414; font-family:'Arial Black', Arial, sans-serif; font-weight:bold; font-size:22px; text-transform:uppercase; color:#141414;">PONTO <span style="color:#B84A27;">CEGO</span></td>
          </tr>
          <tr>
            <td style="padding:28px 4px 8px;">
              <h1 style="margin:0; font-family:'Arial Black', Arial, sans-serif; font-size:24px; line-height:1.15; text-transform:uppercase; color:#141414;">Crie sua nova senha</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 4px 8px; font-size:17px; line-height:1.65; color:#3d372c;">
              <p>${saudacao}</p>
              <p>Recebemos um pedido para criar uma nova senha de acesso ao painel do Ponto Cego. É só clicar no botão abaixo e escolher a senha que quiser:</p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 4px 24px;">
              <a href="${link}" style="display:inline-block; background:#c4231e; color:#ffffff; font-family:Arial, sans-serif; font-weight:bold; font-size:16px; text-decoration:none; padding:14px 28px; border:2px solid #141414; border-right:4px solid #141414; border-bottom:4px solid #141414;">Criar nova senha</a>
            </td>
          </tr>
          <tr>
            <td style="padding:0 4px 28px; font-size:14px; line-height:1.6; color:#3d372c;">
              <p>O botão não funciona? Copie e cole este endereço no navegador:<br><span style="word-break:break-all; color:#c4231e;">${link}</span></p>
              <p>Por segurança, o link vale por pouco tempo e só pode ser usado uma vez. Se você não pediu isso, é só ignorar este e-mail: sua senha continua a mesma.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 4px 24px; border-top:3px solid #141414; font-family:Arial, sans-serif; font-size:12px; color:#7a7058;">Ponto Cego — o detalhe psicológico por trás do que move o mundo.</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Envia o link de nova senha SOMENTE se o e-mail for de um administrador.
 * @returns {Promise<boolean>} true se enviou; false se o e-mail não é de admin.
 */
export async function sendAdminPasswordResetEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return false;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id, nome, email, role')
    .ilike('email', clean)
    .maybeSingle();

  if (!profile || profile.role !== 'admin') return false;

  const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email: profile.email });
  if (error) throw error;

  const tokenHash = data?.properties?.hashed_token;
  if (!tokenHash) throw new Error('Supabase não devolveu o token de recuperação.');

  const base = (process.env.APP_URL || '').replace(/\/$/, '');
  const link = `${base}/admin/redefinir-senha?token_hash=${encodeURIComponent(tokenHash)}`;

  await sendTransactional({
    toEmail: profile.email,
    toName: profile.nome || undefined,
    subject: 'Crie sua nova senha — Ponto Cego',
    htmlContent: buildPasswordResetEmailHtml({ nome: profile.nome, link }),
    textContent: `Para criar sua nova senha, abra este link: ${link}`,
  });
  return true;
}
