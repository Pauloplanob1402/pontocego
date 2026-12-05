// Variáveis de cada provedor dentro do HTML da campanha (trocadas por leitor no envio em massa).
// `provider` = "sender" | "brevo". Sem argumento, segue EMAIL_PROVIDER (no modo "both", usa as da Sender).
// Se alguma sair em texto cru no primeiro envio real, ajuste SENDER_TOKEN_TAG / SENDER_UNSUB_TAG
// (ou BREVO_TOKEN_TAG / BREVO_UNSUB_TAG) na Vercel — não precisa mexer no código.
const pick = (p) => (String(p || process.env.EMAIL_PROVIDER || "sender").trim().toLowerCase() === "brevo" ? "brevo" : "sender");
export const tokenTag = (p) => (pick(p) === "brevo" ? process.env.BREVO_TOKEN_TAG || "{{ contact.TOKEN }}" : process.env.SENDER_TOKEN_TAG || "{{ token }}");
export const unsubTag = (p) => (pick(p) === "brevo" ? process.env.BREVO_UNSUB_TAG || "{{ unsubscribe }}" : process.env.SENDER_UNSUB_TAG || "{$unsubscribe_link}");
// Primeiro nome do leitor dentro do HTML da campanha. Se aparecer em texto cru no primeiro envio real, ajuste
// SENDER_NAME_TAG / BREVO_NAME_TAG na Vercel. Leitor sem nome entra no provedor como "leitor" (ver upsertContact),
// então a saudação nunca fica em branco.
export const nomeTag = (p) => (pick(p) === "brevo" ? process.env.BREVO_NAME_TAG || "{{ contact.FIRSTNAME }}" : process.env.SENDER_NAME_TAG || "{$firstname}");
