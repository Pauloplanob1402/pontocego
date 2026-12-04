// Nome do leitor: limpeza, validação e "primeiro nome". Sem dependências, roda no servidor e no navegador.
const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e", "di", "du", "van", "von", "la", "le"]);
export const NOME_PADRAO = "leitor"; // usado quando o leitor antigo não tem nome (nunca sai "Bom dia, .")

/** "maria da silva" -> "Maria da Silva". Só mexe se tudo estiver em minúsculas ou em MAIÚSCULAS (respeita "McDonald", "DeLuca"). */
function ajustaCaixa(s) {
  if (s !== s.toLowerCase() && s !== s.toUpperCase()) return s;
  return s.toLowerCase().split(" ").map((w, i) => {
    if (i > 0 && PARTICULAS.has(w)) return w;
    return w.replace(/(^|[-'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  }).join(" ");
}

/** Tira espaços sobrando, limita a 80 letras e arruma a caixa. Devolve null se ficar vazio. */
export function cleanName(v) {
  const n = String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, 80);
  return n ? ajustaCaixa(n) : null;
}

/** Nome aceitável: 2+ caracteres, só letras (com acento), espaço, apóstrofo, hífen e ponto. Barra e-mail, link e números. */
export function isValidName(v) {
  const n = String(v || "").trim();
  if (n.length < 2 || n.length > 80) return false;
  if (/@|https?:|www\.|\d/i.test(n)) return false;
  return /^\p{L}[\p{L}'’.\- ]*$/u.test(n);
}

/** Primeiro nome ("Maria da Silva" -> "Maria"). Vazio se não houver. */
export function firstName(v) {
  const n = cleanName(v);
  return n ? n.split(" ")[0].replace(/[.\-']+$/g, "") : "";
}

/** Nome vindo de um link (?n=...): só letras, até 20, primeira maiúscula. Devolve "" se parecer lixo ou for o nome padrão. */
export function safeGreetingName(v) {
  const n = firstName(String(v || "").slice(0, 40));
  if (!n || n.length > 20 || !isValidName(n) || n.toLowerCase() === NOME_PADRAO) return "";
  return n;
}

/** Saudação pelo horário (0-23). */
export function saudacao(hour) {
  const h = Number.isFinite(hour) ? hour : 8;
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}

/** Hora (0-23) em Brasília, não importa o fuso do servidor (a Vercel roda em UTC). */
export function horaBrasilia(date = new Date()) {
  const h = parseInt(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(date), 10);
  return Number.isFinite(h) ? h : 8;
}

/** Textos do topo do e-mail conforme o horário do envio: saudação, emoji e frase de apoio. */
export function saudacaoEmail(min, date = new Date()) {
  const h = horaBrasilia(date);
  const oi = saudacao(h);
  if (h >= 5 && h < 12) return { oi, emoji: "&#9749;", apoio: `Sua leitura de hoje leva ${min} min. Pegue o café, o resto é com a gente.` };
  if (h >= 12 && h < 18) return { oi, emoji: "&#9749;", apoio: `Sua leitura de hoje leva ${min} min. Uma pausa boa para um café, o resto é com a gente.` };
  return { oi, emoji: "&#127769;", apoio: `Sua leitura de hoje leva ${min} min. Acomode-se, o resto é com a gente.` };
}
