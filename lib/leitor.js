// Quem é o leitor que está lendo o site: cookie com o token do assinante (o mesmo uuid dos links do e-mail).
//   pc_leitor  HttpOnly, guarda o token. Só o servidor lê. É o que dá acesso à edição completa.
//   pc_ok      só uma bandeira (sem segredo) para a página saber, antes de pintar, que vale tentar abrir a edição completa.
// Só entra no cookie o token de quem está ATIVO na lista. Descadastrou, perdeu o acesso na próxima leitura.
import { createAdminClient } from "./supabase/adminClient";

export const COOKIE = "pc_leitor";
export const FLAG = "pc_ok";
const ANO = 60 * 60 * 24 * 365;
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Decisão do Paulo (15/12/2026): tudo aberto e gratuito no começo. Por padrão NÃO há muro:
 * toda edição abre inteira, sem pedir e-mail; o cadastro é só um convite depois da leitura.
 * Só volta o muro se LEITURA_LIVRE=0 for definido de propósito na Vercel.
 */
export const muroAtivo = () => String(process.env.LEITURA_LIVRE || "").trim() === "0";

export function lerCookie(req, nome) {
  const raw = String((req.headers && req.headers.cookie) || "");
  for (const par of raw.split(/;\s*/)) {
    const i = par.indexOf("=");
    if (i > 0 && par.slice(0, i) === nome) { try { return decodeURIComponent(par.slice(i + 1)); } catch (_) { return ""; } }
  }
  return "";
}

const seguro = (req) => process.env.NODE_ENV === "production" || String(req.headers["x-forwarded-proto"] || "").includes("https");

export function gravarAcesso(req, res, token) {
  const sec = seguro(req) ? "; Secure" : "";
  res.setHeader("Set-Cookie", [
    `${COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${ANO}; HttpOnly; SameSite=Lax${sec}`,
    `${FLAG}=1; Path=/; Max-Age=${ANO}; SameSite=Lax${sec}`,
  ]);
}

export function limparAcesso(req, res) {
  const sec = seguro(req) ? "; Secure" : "";
  res.setHeader("Set-Cookie", [
    `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${sec}`,
    `${FLAG}=; Path=/; Max-Age=0; SameSite=Lax${sec}`,
  ]);
}

/** O token do cookie é de um assinante ativo? Devolve { id, nome, token } ou null. */
export async function leitorAtivo(req) {
  const token = lerCookie(req, COOKIE);
  if (!UUID.test(token)) return null;
  const { data } = await createAdminClient().from("subscribers").select("id, nome, status").eq("token", token).maybeSingle();
  return data && data.status === "active" ? { id: data.id, nome: data.nome, token } : null;
}

/** Só caminhos de edição voltam do e-mail para o site. Qualquer outra coisa vira "/" (nada de redirecionar para fora). */
export function caminhoSeguro(p) {
  const s = String(p || "");
  return /^\/edicoes\/[0-9A-Za-z-]{1,12}$/.test(s) ? s : "";
}
