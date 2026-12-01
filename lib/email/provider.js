// Provedor de e-mail: Brevo. Mantido atrás desta camada para o resto do código
// não depender do provedor (se um dia trocar, só este arquivo e brevo.js mudam).
import { emailProvider as brevoProvider, sendTransactionalEmail as brevoSend } from './brevo';

export function getEmailProvider() {
  return brevoProvider;
}

// API usada pelo resto do código: `emailProvider.sendWelcome(...)`, etc.
export const emailProvider = brevoProvider;

/** E-mail avulso (transacional) com assunto próprio. */
export function sendTransactional(args) {
  return brevoSend(args);
}
