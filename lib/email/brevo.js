// Provedor de e-mail Brevo (https://developers.brevo.com). Expõe o MESMO formato
// de `emailProvider` que lib/sender/client.js, então o resto do site não precisa
// saber qual provedor está ativo. A escolha é feita em lib/email/provider.js
// pela variável de ambiente EMAIL_PROVIDER.
//
// Variáveis: BREVO_API_KEY, BREVO_LIST_ID, BREVO_FROM_EMAIL (opcional, cai em
// SENDER_FROM_EMAIL), BREVO_FROM_NAME (opcional, cai em SENDER_FROM_NAME).
//
// Endpoints usados (API v3, cabeçalho `api-key`):
//   POST /contacts                                  cria/atualiza contato e põe na lista
//   POST /contacts/lists/{id}/contacts/remove       tira o contato da lista
//   POST /smtp/email                                e-mail avulso (teste, boas-vindas, presente)
//   POST /emailCampaigns  +  POST /emailCampaigns/{id}/sendNow    campanha para a lista

const BASE = 'https://api.brevo.com/v3';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Quando o Brevo responde 429 (Too Many Requests) esperamos o tempo que ele indica
// (cabeçalho Retry-After / x-sib-ratelimit-reset, em segundos) e tentamos de novo.
const MAX_RETRIES_429 = 5;

async function brevoFetch(path, { method = 'GET', body } = {}, attempt = 0) {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error('BREVO_API_KEY não configurada.');

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 429 && attempt < MAX_RETRIES_429) {
    const hinted = Number(res.headers.get('retry-after') || res.headers.get('x-sib-ratelimit-reset'));
    const waitMs = Math.min(Number.isFinite(hinted) && hinted > 0 ? hinted * 1000 + 100 : 1000 * 2 ** attempt, 10000);
    await sleep(waitMs);
    return brevoFetch(path, { method, body }, attempt + 1);
  }

  // Vários endpoints do Brevo respondem 201/204 sem corpo.
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const detail = data && typeof data === 'object' ? JSON.stringify(data) : text || res.statusText;
    const err = new Error(`Brevo API error (${res.status}) em ${path}: ${detail}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function fromAddress() {
  const email = process.env.BREVO_FROM_EMAIL || process.env.SENDER_FROM_EMAIL;
  if (!email) throw new Error('BREVO_FROM_EMAIL (ou SENDER_FROM_EMAIL) não configurado.');
  return { email, name: process.env.BREVO_FROM_NAME || process.env.SENDER_FROM_NAME || 'Ponto Cego' };
}

function listId() {
  const id = Number(process.env.BREVO_LIST_ID);
  if (!id) throw new Error('BREVO_LIST_ID não configurado (use o número da lista).');
  return id;
}

/**
 * O template da newsletter traz o link de descadastro da Sender ({{unsubscribe_link}}),
 * que no Brevo não existe. Removemos esse trecho aqui. Nas campanhas, o Brevo
 * acrescenta sozinho o rodapé de descadastro dele quando não detecta o link.
 */
export function stripSenderUnsubscribe(html) {
  return (html || '')
    .replace(/<br>\s*<!--[^>]*-->\s*<a href="\{\{unsubscribe_link\}\}"[^>]*>\{\{unsubscribe_text\}\}<\/a>/g, '')
    .replace(/\{\{\s*unsubscribe_(link|text)\s*\}\}/g, '');
}

/** Cria ou atualiza o contato (com nome) e o coloca na lista do Ponto Cego. */
export async function upsertContact({ email, nome }) {
  const body = { email, listIds: [listId()], updateEnabled: true };
  if (nome) body.attributes = { FIRSTNAME: nome };
  return brevoFetch('/contacts', { method: 'POST', body });
}

/** Tira o contato da lista (ele deixa de receber a newsletter). */
export async function removeContact(email) {
  try {
    return await brevoFetch(`/contacts/lists/${listId()}/contacts/remove`, {
      method: 'POST',
      body: { emails: [email] },
    });
  } catch (err) {
    // Contato que nunca esteve na lista não é erro para quem quer descadastrar.
    if (err.status === 404) return null;
    throw err;
  }
}

/**
 * Lê a lista do Brevo (500 contatos por chamada). Devolve um Map e-mail -> nome (FIRSTNAME)
 * e se o Brevo informou os atributos (se não informou, não dá para comparar nomes).
 */
async function listContacts() {
  const map = new Map();
  let hasAttrs = false;
  const limit = 500;
  for (let offset = 0; ; offset += limit) {
    const data = await brevoFetch(`/contacts/lists/${listId()}/contacts?limit=${limit}&offset=${offset}`);
    const page = data?.contacts || [];
    page.forEach((c) => {
      if (!c?.email) return;
      if (c.attributes && typeof c.attributes === 'object') hasAttrs = true;
      map.set(String(c.email).toLowerCase(), String(c.attributes?.FIRSTNAME || '').trim());
    });
    if (page.length < limit) break;
  }
  return { map, hasAttrs };
}

/**
 * O merge tag {{ contact.FIRSTNAME }} só funciona se o atributo FIRSTNAME existir
 * na conta do Brevo (o nome precisa ser idêntico ao da página "Atributos de contato").
 * Se não existir, o e-mail sai com o nome em branco. Aqui garantimos que existe.
 */
async function ensureNameAttribute() {
  const data = await brevoFetch('/contacts/attributes');
  const exists = (data?.attributes || []).some((a) => String(a?.name).toUpperCase() === 'FIRSTNAME');
  if (exists) return;
  await brevoFetch('/contacts/attributes/normal/FIRSTNAME', { method: 'POST', body: { type: 'text' } });
}

/**
 * Espelha no Brevo os assinantes ativos do Supabase, ANTES de cada campanha.
 * Motivo: a campanha do Brevo é enviada para a LISTA do Brevo, não para o Supabase.
 * Sem isso, quem assinou mas ainda não está na lista não recebe, e lista vazia
 * dá o erro "There are no contacts associated with the given recipients info".
 *  1) coloca todo assinante ativo na lista (cria ou atualiza o contato);
 *  2) tira da lista quem não é mais assinante ativo (cancelou, expirou, etc.).
 *     Para desligar esta etapa, defina BREVO_SYNC_REMOVE=false na Vercel.
 */
export async function syncSubscribers(subscribers) {
  const activeEmails = new Set(subscribers.map((s) => s.email.trim().toLowerCase()));
  await ensureNameAttribute();

  // Antes: um POST /contacts para CADA assinante ativo, a cada envio — com centenas de
  // assinantes isso estourava o limite de requisições do Brevo (erro 429 Too Many Requests).
  // Agora lemos a lista uma vez (500 contatos por chamada) e só enviamos quem falta ou
  // quem teve o NOME alterado aqui no site (ex.: assinante pediu para corrigir o nome).
  const { map: inList, hasAttrs } = await listContacts();
  const missing = subscribers.filter((s) => {
    const email = s.email.trim().toLowerCase();
    if (!inList.has(email)) return true;
    const nome = (s.nome || '').trim();
    return hasAttrs && nome !== '' && inList.get(email) !== nome;
  });

  // Ritmo controlado: no máximo ~9 pedidos por segundo e 4 ao mesmo tempo.
  const running = new Set();
  const jobs = [];
  for (const s of missing) {
    const job = upsertContact({ email: s.email.trim(), nome: s.nome }).finally(() => running.delete(job));
    running.add(job);
    jobs.push(job);
    if (running.size >= 4) await Promise.race(running).catch(() => {});
    await sleep(110);
  }
  await Promise.all(jobs);

  let removed = 0;
  if (String(process.env.BREVO_SYNC_REMOVE).toLowerCase() !== 'false') {
    const extras = [...inList.keys()].filter((e) => !activeEmails.has(e));
    for (let i = 0; i < extras.length; i += 100) {
      await brevoFetch(`/contacts/lists/${listId()}/contacts/remove`, {
        method: 'POST',
        body: { emails: extras.slice(i, i + 100) },
      });
      removed += Math.min(100, extras.length - i);
    }
  }
  const semNome = subscribers.filter((s) => !(s.nome || '').trim()).length;
  return { synced: subscribers.length, added: missing.length, removed, semNome };
}

/** E-mail avulso (não usa lista nem campanha). */
export async function sendTransactionalEmail({ toEmail, toName, subject, htmlContent, textContent }) {
  const body = {
    sender: fromAddress(),
    to: [toName ? { email: toEmail, name: toName } : { email: toEmail }],
    subject,
    htmlContent: stripSenderUnsubscribe(htmlContent),
  };
  if (textContent) body.textContent = textContent;
  return brevoFetch('/smtp/email', { method: 'POST', body });
}

async function createCampaign({ subject, htmlContent, scheduledAtIso }) {
  const body = {
    name: `${subject} (${new Date().toISOString()})`,
    subject,
    sender: fromAddress(),
    type: 'classic',
    htmlContent: stripSenderUnsubscribe(htmlContent),
    recipients: { listIds: [listId()] },
  };
  if (scheduledAtIso) body.scheduledAt = scheduledAtIso;
  const created = await brevoFetch('/emailCampaigns', { method: 'POST', body });
  // Mesmo formato que o cliente da Sender devolve: dispatch.js lê `campaign.data.id`.
  return { data: { id: created?.id } };
}

export const emailProvider = {
  // Como {{nome}} e {{email}} viram variáveis de cada destinatário no envio em massa.
  mergeTags: { nome: '{{ contact.FIRSTNAME }}', email: '{{ contact.EMAIL }}' },

  async upsertContact({ email, nome }) {
    return upsertContact({ email, nome });
  },
  async removeContact(email) {
    return removeContact(email);
  },
  // O Brevo envia cada campanha para a lista inteira, então dividir A/B duplicaria o e-mail.
  supportsAbTest: false,
  async syncSubscribers(subscribers) {
    return syncSubscribers(subscribers);
  },
  async sendNewsletter({ subject, htmlContent }) {
    const campaign = await createCampaign({ subject, htmlContent });
    await brevoFetch(`/emailCampaigns/${campaign.data.id}/sendNow`, { method: 'POST' });
    return campaign;
  },
  async scheduleNewsletter({ subject, htmlContent, scheduledAtIso }) {
    return createCampaign({ subject, htmlContent, scheduledAtIso });
  },
  async sendTest({ toEmail, subject, htmlContent, textContent }) {
    return sendTransactionalEmail({ toEmail, subject: `[TESTE] ${subject}`, htmlContent, textContent });
  },
  async sendWelcome({ toEmail, htmlContent }) {
    return sendTransactionalEmail({ toEmail, subject: 'Bem-vindo ao Ponto Cego', htmlContent });
  },
};
