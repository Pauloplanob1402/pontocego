import { track } from "@vercel/analytics";

/**
 * Eventos de funil (Vercel Web Analytics).
 * Regra: nunca enviar e-mail, nome ou texto digitado — só origem, página e nº da edição.
 * Se o Analytics não estiver ativo no painel da Vercel, isto simplesmente não registra nada.
 */
export function trackEvent(nome, props = {}) {
  try {
    const limpo = {};
    for (const chave of ["origem", "pagina", "edicao", "motivo"]) {
      if (props[chave] != null && props[chave] !== "") limpo[chave] = String(props[chave]).slice(0, 80);
    }
    track(nome, limpo);
  } catch (_) { /* medição nunca pode quebrar a leitura nem a assinatura */ }
}
