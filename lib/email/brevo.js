// Cliente Brevo (https://developers.brevo.com) — API v3, cabeçalho `api-key`.
// Variáveis: BREVO_API_KEY, BREVO_LIST_ID, BREVO_FROM_EMAIL, BREVO_FROM_NAME.
//
// Endpoints usados:
//   POST /contacts                                  cria/atualiza contato e põe na lista
//   POST /contacts/lists/{id}/contacts/remove       tira o contato da lista
//   GET  /contacts/lists/{id}/contacts              lê a lista (para sincronizar)
//   POST /smtp/email                                e-mail avulso (teste, confirmação, senha)
//   POST /emailCampaigns  +  /emailCampaigns/{id}/sendNow    campanha para a lista

import { firstName, NOME_PADRAO } from "../names";
import { htmlToText } from "./text";
import { replyToAddress } from "./deliverability";

const BASE = "https://api.brevo.com/v3";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_RETRIES_429 = 5;

async function brevoFetch(path, { method = "GET", body } = {}, attempt = 0) {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error("BREVO_API_KEY não configurada.");

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  // 429 = limite de requisições: espera o tempo indicado e tenta de novo.
  if (res.status === 429 && attempt < MAX_RETRIES_429) {
    const hinted = Number(res.headers.get("retry-after") || res.headers.get("x-sib-ratelimit-reset"));
    const waitMs = Math.min(Number.isFinite(hinted) && hinted > 0 ? hinted * 1000 + 100 : 1000 * 2 ** attempt, 10000);
    await sleep(waitMs);
    return brevoFetch(path, { method, body }, attempt + 1);
  }

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    const detail = data && typeof data === "object" ? JSON.stringify(data) : text || res.statusText;
    const err = new Error(`Brevo API error (${res.status}) em ${path}: ${detail}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function fromAddress() {
  const email = process.env.BREVO_FROM_EMAIL;
  if (!email) throw new Error("BREVO_FROM_EMAIL não configurado.");
  return { email, name: process.env.BREVO_FROM_NAME || "Ponto Cego" };
}

function listId() {
  const id = Number(process.env.BREVO_LIST_ID);
  if (!id) throw new Error("BREVO_LIST_ID não configurado (use o número da lista).");
  return id;
}

/** Cria ou atualiza o contato e o coloca na lista. TOKEN identifica o leitor nos links do e-mail. */
export async function upsertContact({ email, nome, token }) {
  const body = { email, listIds: [listId()], updateEnabled: true };
  const attributes = {};
  attributes.FIRSTNAME = firstName(nome) || NOME_PADRAO; // sem nome: "leitor", para a saudação nunca ficar em branco
  if (token) attributes.TOKEN = token;
  if (Object.keys(attributes).length) body.attributes = attributes;
  return brevoFetch("/contacts", { method: "POST", body });
}

/** Tira o contato da lista (ele deixa de receber a newsletter). */
export async function removeContact(email) {
  try {
    return await brevoFetch(`/contacts/lists/${listId()}/contacts/remove`, { method: "POST", body: { emails: [email] } });
  } catch (err) {
    if (err.status === 404) return null; // nunca esteve na lista: não é erro
    throw err;
  }
}

/** Lê a lista inteira (500 por chamada). Devolve Map email -> { nome, token }. */
async function listContacts() {
  const map = new Map();
  let hasAttrs = false;
  const limit = 500;
  for (let offset = 0; ; offset += limit) {
    const data = await brevoFetch(`/contacts/lists/${listId()}/contacts?limit=${limit}&offset=${offset}`);
    const page = data?.contacts || [];
    page.forEach((c) => {
      if (!c?.email) return;
      if (c.attributes && typeof c.attributes === "object") hasAttrs = true;
      map.set(String(c.email).toLowerCase(), {
        nome: String(c.attributes?.FIRSTNAME || "").trim(),
        token: String(c.attributes?.TOKEN || "").trim(),
      });
    });
    if (page.length < limit) break;
  }
  return { map, hasAttrs };
}

/** Garante que os atributos FIRSTNAME e TOKEN existem na conta (senão o merge tag sai em branco). */
async function ensureAttributes() {
  const data = await brevoFetch("/contacts/attributes");
  const have = new Set((data?.attributes || []).map((a) => String(a?.name).toUpperCase()));
  for (const name of ["FIRSTNAME", "TOKEN"]) {
    if (!have.has(name)) await brevoFetch(`/contacts/attributes/normal/${name}`, { method: "POST", body: { type: "text" } });
  }
}

/**
 * Espelha no Brevo os assinantes ativos do Supabase ANTES de cada campanha.
 * A campanha vai para a LISTA do Brevo, então ela precisa estar igual ao Supabase.
 *  1) coloca/atualiza quem falta ou mudou de nome/token;
 *  2) tira da lista quem não está mais ativo (BREVO_SYNC_REMOVE=false desliga).
 */
export async function syncSubscribers(subscribers) {
  const activeEmails = new Set(subscribers.map((s) => s.email.trim().toLowerCase()));
  await ensureAttributes();

  const { map: inList, hasAttrs } = await listContacts();
  const missing = subscribers.filter((s) => {
    const email = s.email.trim().toLowerCase();
    const cur = inList.get(email);
    if (!cur) return true;
    if (!hasAttrs) return false;
    const nome = firstName(s.nome) || NOME_PADRAO;
    return cur.nome !== nome || (s.token && cur.token !== String(s.token));
  });

  // Ritmo controlado: ~9 pedidos por segundo, 4 ao mesmo tempo.
  const running = new Set();
  const jobs = [];
  for (const s of missing) {
    const job = upsertContact({ email: s.email.trim(), nome: s.nome, token: s.token }).finally(() => running.delete(job));
    running.add(job);
    jobs.push(job);
    if (running.size >= 4) await Promise.race(running).catch(() => {});
    await sleep(110);
  }
  await Promise.all(jobs);

  let removed = 0;
  if (String(process.env.BREVO_SYNC_REMOVE).toLowerCase() !== "false") {
    const extras = [...inList.keys()].filter((e) => !activeEmails.has(e));
    for (let i = 0; i < extras.length; i += 100) {
      await brevoFetch(`/contacts/lists/${listId()}/contacts/remove`, { method: "POST", body: { emails: extras.slice(i, i + 100) } });
      removed += Math.min(100, extras.length - i);
    }
  }
  return { synced: subscribers.length, added: missing.length, removed };
}

/** E-mail avulso (não usa lista nem campanha). Sempre html + text; Reply-To real do domínio; `headers` opcionais (List-Unsubscribe). */
export async function sendTransactionalEmail({ toEmail, toName, subject, htmlContent, textContent, headers, fromName: fromNameOverride }) {
  const from = fromAddress();
  const body = {
    sender: fromNameOverride ? { ...from, name: fromNameOverride } : from,
    replyTo: { email: replyToAddress() },
    to: [toName ? { email: toEmail, name: toName } : { email: toEmail }],
    subject,
    htmlContent,
    textContent: textContent || htmlToText(htmlContent),
  };
  if (headers && Object.keys(headers).length) body.headers = headers;
  return brevoFetch("/smtp/email", { method: "POST", body });
}

async function createCampaign({ subject, htmlContent }) {
  // Na Brevo remetente e resposta são campos separados: a edição sai de
  // BREVO_FROM_EMAIL (edicao@ptcego.com.br) e a resposta vai para oi@.
  const body = {
    name: `${subject} (${new Date().toISOString()})`,
    subject,
    sender: fromAddress(),
    replyTo: replyToAddress(),
    type: "classic",
    htmlContent,
    recipients: { listIds: [listId()] },
  };
  const created = await brevoFetch("/emailCampaigns", { method: "POST", body });
  return { id: created?.id };
}

/** Cria a campanha e dispara agora para a lista. Devolve { id }. */
export async function sendCampaignNow({ subject, htmlContent }) {
  const campaign = await createCampaign({ subject, htmlContent });
  await brevoFetch(`/emailCampaigns/${campaign.id}/sendNow`, { method: "POST" });
  return campaign;
}
