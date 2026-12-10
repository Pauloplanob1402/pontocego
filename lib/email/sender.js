// Cliente Sender (https://api.sender.net/v2) — cabeçalho `Authorization: Bearer`.
// Variáveis: SENDER_API_KEY, SENDER_GROUP_ID, SENDER_FROM_EMAIL, SENDER_FROM_NAME.
//
// Endpoints usados:
//   POST   /subscribers                    cria o leitor (já dentro do grupo)
//   PATCH  /subscribers/{email}            atualiza leitor que já existia
//   POST   /subscribers/groups/{id}        põe leitores no grupo
//   DELETE /subscribers/groups/{id}        tira leitores do grupo
//   GET    /groups/{id}/subscribers        lê o grupo (para sincronizar e achar quem cancelou)
//   GET/POST /fields                       garante o campo "token"
//   POST   /message/send                   e-mail avulso (teste, confirmação, senha)
//   POST   /campaigns + /campaigns/{id}/send   campanha para o grupo
//
// ATENÇÃO: webhooks da Sender são só de plano pago. No plano grátis, quem cancela pelo
// rodapé da campanha é detectado por `syncSubscribers` (antes de cada envio) e pelo cron
// /api/cron/sync-sender, lendo o status do leitor no grupo.

import { firstName, NOME_PADRAO } from "../names";
import { htmlToText } from "./text";
import { replyToAddress } from "./deliverability";

const BASE = "https://api.sender.net/v2";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_RETRIES_429 = 5;

async function senderFetch(path, { method = "GET", body } = {}, attempt = 0) {
  const key = process.env.SENDER_API_KEY;
  if (!key) throw new Error("SENDER_API_KEY não configurada.");

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 429 && attempt < MAX_RETRIES_429) {
    const hinted = Number(res.headers.get("retry-after"));
    const waitMs = Math.min(Number.isFinite(hinted) && hinted > 0 ? hinted * 1000 + 100 : 1000 * 2 ** attempt, 10000);
    await sleep(waitMs);
    return senderFetch(path, { method, body }, attempt + 1);
  }

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    const detail = data && typeof data === "object" ? JSON.stringify(data) : text || res.statusText;
    const err = new Error(`Sender API error (${res.status}) em ${path}: ${detail}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

/** ID do grupo: usa SENDER_GROUP_ID; se não houver, procura na Sender o grupo chamado "Ponto Cego" (ou SENDER_GROUP_NAME). */
let groupCache = null;
async function groupId() {
  if (process.env.SENDER_GROUP_ID) return String(process.env.SENDER_GROUP_ID);
  if (groupCache) return groupCache;
  const wanted = String(process.env.SENDER_GROUP_NAME || "Ponto Cego").trim().toLowerCase();
  const data = await senderFetch("/groups");
  const list = Array.isArray(data?.data) ? data.data : [];
  const hit = list.find((g) => String(g?.title || g?.name || "").trim().toLowerCase() === wanted);
  if (!hit?.id) throw new Error(`Grupo "${process.env.SENDER_GROUP_NAME || "Ponto Cego"}" não encontrado na Sender. Crie o grupo com esse nome (Subscribers > Groups) ou preencha SENDER_GROUP_ID.`);
  groupCache = String(hit.id);
  return groupCache;
}
function fromEmail() {
  const email = process.env.SENDER_FROM_EMAIL;
  if (!email) throw new Error("SENDER_FROM_EMAIL não configurado.");
  return email;
}
const fromName = () => process.env.SENDER_FROM_NAME || "Ponto Cego";

/** Garante que o campo personalizado "token" existe na conta (identifica o leitor nos links do e-mail). */
let fieldsOk = false;
async function ensureFields() {
  if (fieldsOk) return;
  const data = await senderFetch("/fields");
  const list = Array.isArray(data?.data) ? data.data : [];
  const have = list.some((f) => String(f?.title || f?.name || "").toLowerCase() === "token");
  if (!have) await senderFetch("/fields", { method: "POST", body: { title: "token", type: "text" } });
  fieldsOk = true;
}

/** Cria ou atualiza o leitor e o coloca no grupo. */
export async function upsertContact({ email, nome, token }) {
  await ensureFields();
  const [first, ...rest] = String(nome || "").trim().split(/\s+/).filter(Boolean);
  const firstname = first ? firstName(first) || NOME_PADRAO : NOME_PADRAO; // sem nome: "leitor", para a saudação nunca ficar em branco
  const body = { email, groups: [(await groupId())], trigger_automation: false };
  if (firstname) body.firstname = firstname;
  if (rest.length) body.lastname = rest.join(" ");
  if (token) body.fields = { "{$token}": String(token) };
  try {
    return await senderFetch("/subscribers", { method: "POST", body });
  } catch (err) {
    // Já existe: atualiza os dados e garante o grupo.
    if (err.status === 409 || err.status === 422) {
      const { groups, trigger_automation, ...patch } = body;
      await senderFetch(`/subscribers/${encodeURIComponent(email)}`, { method: "PATCH", body: patch });
      return senderFetch(`/subscribers/groups/${(await groupId())}`, { method: "POST", body: { subscribers: [email] } });
    }
    throw err;
  }
}

/** Tira o leitor do grupo (ele deixa de receber a newsletter). */
export async function removeContact(email) {
  try {
    return await senderFetch(`/subscribers/groups/${(await groupId())}`, { method: "DELETE", body: { subscribers: [email] } });
  } catch (err) {
    if (err.status === 404) return null; // nunca esteve no grupo: não é erro
    throw err;
  }
}

/** Lê o grupo inteiro. Devolve Map email -> status ("active", "unsubscribed", "bounced"...). */
async function listGroup() {
  const map = new Map();
  map.names = new Map(); // email -> firstname que a Sender tem hoje (só preenchido se a API devolver o campo)
  for (let page = 1; page <= 500; page++) {
    let data;
    try {
      data = await senderFetch(`/groups/${(await groupId())}/subscribers?page=${page}`);
    } catch (err) {
      // Grupo vazio: a Sender responde 400 "This group has no active subscribers". Não é erro: só não há ninguém ainda.
      if (err.status === 400 && /no (active )?subscribers/i.test(JSON.stringify(err.data || err.message))) break;
      throw err;
    }
    const rows = Array.isArray(data?.data) ? data.data : [];
    const firstEmail = String(rows[0]?.email || "").toLowerCase();
    if (page > 1 && firstEmail && map.has(firstEmail) && !data?.meta?.last_page) break; // a API ignorou a página: evita laço infinito
    rows.forEach((c) => {
      if (!c?.email) return;
      const st = c.status?.email ?? c.status ?? "active";
      map.set(String(c.email).toLowerCase(), String(typeof st === "object" ? "active" : st).toLowerCase());
      if (Object.prototype.hasOwnProperty.call(c, "firstname")) map.names.set(String(c.email).toLowerCase(), String(c.firstname || "").trim());
    });
    const last = Number(data?.meta?.last_page);
    if (!rows.length || (last && page >= last)) break;
  }
  return map;
}

/** Traduz o status da Sender para o status do Supabase (null = segue ativo). */
export function toLocalStatus(senderStatus) {
  const s = String(senderStatus || "").toLowerCase();
  if (!s || s === "active") return null;
  if (s.includes("unsub")) return "unsubscribed";
  if (s.includes("bounce") || s.includes("spam") || s.includes("complain") || s.includes("block") || s.includes("invalid")) return "bounced";
  return null;
}

/**
 * Lê o grupo da Sender e devolve quem cancelou ou deu erro lá (sem alterar nada).
 * @returns {Promise<{ email: string, status: "unsubscribed"|"bounced" }[]>}
 */
export async function findBlocked() {
  const inGroup = await listGroup();
  const out = [];
  inGroup.forEach((st, email) => { const local = toLocalStatus(st); if (local) out.push({ email, status: local }); });
  return out;
}

/**
 * Espelha na Sender os assinantes ativos do Supabase ANTES de cada campanha.
 *  1) quem cancelou/deu erro na Sender NÃO é recolocado: vai em `blocked` para o Supabase acompanhar;
 *  2) coloca no grupo quem falta;
 *  3) tira do grupo quem não está mais ativo (SENDER_SYNC_REMOVE=false desliga).
 */
export async function syncSubscribers(subscribers) {
  const activeEmails = new Set(subscribers.map((s) => s.email.trim().toLowerCase()));
  const inGroup = await listGroup();

  const blocked = [];
  inGroup.forEach((st, email) => { const local = toLocalStatus(st); if (local && activeEmails.has(email)) blocked.push({ email, status: local }); });
  const blockedSet = new Set(blocked.map((b) => b.email));

  const missing = subscribers.filter((s) => {
    const email = s.email.trim().toLowerCase();
    if (blockedSet.has(email)) return false;
    if (!inGroup.has(email)) return true;
    // Já está no grupo: só reenvia se a Sender informou o nome e ele está diferente (nome novo, editado no admin ou vazio).
    if (!inGroup.names.has(email)) return false;
    return inGroup.names.get(email) !== (firstName(s.nome) || NOME_PADRAO);
  });

  // Ritmo controlado: 4 ao mesmo tempo, com pausa curta.
  const running = new Set();
  const jobs = [];
  for (const s of missing) {
    const job = upsertContact({ email: s.email.trim(), nome: s.nome, token: s.token }).finally(() => running.delete(job));
    running.add(job);
    jobs.push(job);
    if (running.size >= 4) await Promise.race(running).catch(() => {});
    await sleep(120);
  }
  await Promise.all(jobs);

  let removed = 0;
  if (String(process.env.SENDER_SYNC_REMOVE).toLowerCase() !== "false") {
    const extras = [...inGroup.keys()].filter((e) => !activeEmails.has(e));
    for (let i = 0; i < extras.length; i += 100) {
      await senderFetch(`/subscribers/groups/${(await groupId())}`, { method: "DELETE", body: { subscribers: extras.slice(i, i + 100) } });
      removed += Math.min(100, extras.length - i);
    }
  }
  return { synced: subscribers.length, added: missing.length, removed, blocked };
}

/**
 * E-mail avulso (não usa grupo nem campanha). Sempre multipart: html + text (gerado do HTML se não vier pronto).
 * `headers` (ex.: List-Unsubscribe) e `fromName` são opcionais. Reply-To sempre aponta para um endereço real do domínio.
 */
export async function sendTransactionalEmail({ toEmail, toName, subject, htmlContent, textContent, headers, fromName: fromNameOverride }) {
  const body = {
    from: { email: fromEmail(), name: fromNameOverride || fromName() },
    to: toName ? { email: toEmail, name: toName } : { email: toEmail },
    subject,
    html: htmlContent,
    text: textContent || htmlToText(htmlContent),
    headers: { "Reply-To": replyToAddress(), ...(headers || {}) },
  };
  let data;
  try {
    data = await senderFetch("/message/send", { method: "POST", body });
  } catch (err) {
    // Se a Sender recusar os cabeçalhos extras, o e-mail ainda sai (sem eles) e o motivo fica no log.
    if (err.status >= 400 && err.status < 500 && err.status !== 401 && err.status !== 429) {
      console.error("[sender] recusou cabeçalhos extras, reenviando sem eles:", err.message.slice(0, 300));
      const { headers: _h, ...semHeaders } = body;
      data = await senderFetch("/message/send", { method: "POST", body: semHeaders });
    } else throw err;
  }
  // A Sender às vezes responde 200 com success:false. Isso NÃO é envio: vira erro de verdade.
  if (data && typeof data === "object" && data.success === false) {
    throw new Error("Sender recusou o e-mail avulso: " + JSON.stringify(data).slice(0, 400));
  }
  console.log("[sender] e-mail avulso aceito para", toEmail, JSON.stringify(data).slice(0, 200));
  return data;
}

/** Cria a campanha para o grupo e dispara agora. Devolve { id }.
 * Na campanha da Sender, `reply_to` é o endereço que aparece como remetente
 * (não há campo separado): por isso vai o remetente da edição
 * (SENDER_FROM_EMAIL, edicao@ptcego.com.br), e não o de resposta (oi@).
 * Resposta direta à edição cai em edicao@, que encaminha para a caixa da
 * equipe; o oi@ segue como contato no site, no rodapé e no Reply-To dos
 * e-mails avulsos, onde a Sender permite separar. */
export async function sendCampaignNow({ subject, htmlContent }) {
  const created = await senderFetch("/campaigns", {
    method: "POST",
    body: {
      title: `${subject} (${new Date().toISOString()})`,
      subject,
      from: fromName(),
      reply_to: fromEmail(),
      content_type: "html",
      content: htmlContent,
      groups: [(await groupId())],
    },
  });
  const id = created?.data?.id;
  if (!id) throw new Error("A Sender não devolveu o id da campanha: " + JSON.stringify(created));
  await senderFetch(`/campaigns/${id}/send`, { method: "POST" });
  return { id };
}

// Usado pelas rotas antigas (pages/api/newsletter/*, exclude-subscriber) via lib/email/provider.js.
export const emailProvider = {
  async removeContact(email) { return removeContact(email); },
  async sendTest({ toEmail, subject, htmlContent, textContent }) {
    return sendTransactionalEmail({ toEmail, subject: `[TESTE] ${subject}`, htmlContent, textContent });
  },
};
