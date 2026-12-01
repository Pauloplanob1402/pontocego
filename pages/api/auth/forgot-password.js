// "Esqueci minha senha" do painel admin. Responde SEMPRE igual, exista o e-mail
// ou não (e seja admin ou não), para ninguém descobrir quem tem conta.
import { sendAdminPasswordResetEmail } from '../../../lib/auth/passwordReset';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: 'Informe o e-mail.' });

  try {
    await sendAdminPasswordResetEmail(email);
  } catch (err) {
    console.error('Erro em /api/auth/forgot-password:', err.message);
  }
  return res.status(200).json({ ok: true });
}
