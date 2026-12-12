// "Colar edição inteira": lê um texto único, com marcadores simples, e devolve
// as operações para preencher os campos do editor. Função pura (sem React).
//
// Regras do formato (bem tolerante):
//  - Seções começam com uma linha "# ESPELHO DO DIA", "# PONTO CEGO", "# NO RADAR",
//    "# FORA DE SÉRIE" ou "# A PAUSA" (os # são opcionais).
//  - Dentro da seção, cada campo começa com "Nome do campo: valor". O valor pode
//    continuar nas linhas seguintes até o próximo campo.
//  - No texto do Ponto Cego (a história principal), cada linha vira um parágrafo; "## algo" vira subtítulo
//    e "> algo" vira frase em destaque.
//  - No Radar, cada nota começa com "## Título da nota" (ou "Nota 1") e tem 4 itens, nesta ordem:
//    ## Título, Tema, Texto, Fontes (uma por linha, com "- "). "Fontes:" dentro da nota é rótulo, nunca título.

import { splitSources, extractTrailingSources } from "./html";
import { radarProblems, radarGeoProblems, isAiChatter, fontesProblems, leakProblems, EMPTY_CONTENT, TEMAS_RADAR } from "./edition";

const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const SECTIONS = {
  "espelho do dia": "espelho", "espelho": "espelho",
  "o ponto cego": "angulo", "ponto cego": "angulo", "o angulo morto": "angulo", "angulo morto": "angulo",
  "no radar": "radar", "radar": "radar",
  "citacao do dia": "citacao", "a citacao do dia": "citacao", "fora de serie": "fora", "desfecho do ponto cego": "fora", "o desfecho do ponto cego": "fora",
  "a pausa": "pausa", "pausa": "pausa",
};

const LABELS = {
  top: { "assunto": "assunto", "descoberta": "pontoCego", "a descoberta": "pontoCego", "resumo": "pontoCego", "ponto cego": "pontoCego", "frase do ponto cego": "pontoCego", "frase": "pontoCego", "temas": "temas", "minutos": "minutos", "minutos de leitura": "minutos", "leitura": "minutos", "criterio": "nota", "criterio da escolha": "nota" },
  espelho: { "pergunta": "texto", "pergunta de abertura": "texto", "texto": "texto", "apoio": "sub", "linha de apoio": "sub" },
  citacao: { "frase": "frase", "citacao": "frase", "texto": "frase", "autor": "autor", "fonte": "fonte" },
  angulo: { "tema": "tag", "autor": "autor", "titulo": "titulo", "linha fina": "dek", "dek": "dek", "texto": "corpo", "corpo": "corpo", "ideia chave": "ideiaChave", "a ideia chave": "ideiaChave", "ideia que fica": "ideiaChave", "a ideia que fica": "ideiaChave", "para aplicar agora": "paraLevar", "para aplicar": "paraLevar", "para levar hoje": "paraLevar", "para levar": "paraLevar", "fontes": "fontes", "fonte": "fontes" },
  radar: { "tema": "tag", "titulo": "titulo", "texto": "texto", "ponto cego": "descartado", "fontes": "fontes", "fonte": "fontes" },
  fora: { "numero": "numero", "numero em destaque": "numero", "legenda": "legenda", "legenda do numero": "legenda", "titulo": "titulo", "texto": "texto", "conversa": "conversa", "para a conversa de hoje": "conversa", "para a conversa": "conversa", "fonte": "fonte" },
  pausa: { "texto": "texto", "fechamento": "texto", "texto de fechamento": "texto", "tipo": "tipo", "indicacao": "titulo", "titulo": "titulo", "autor": "autor", "autor e ano": "autor", "por que indicar": "porque", "por que": "porque", "porque": "porque", "pergunta": "pergunta", "pergunta para o leitor": "pergunta" },
};

const SINGLE = new Set(["dek", "nota", "assunto", "pontoCego", "temas", "minutos", "tag", "autor", "titulo", "numero", "legenda", "fonte", "tipo"]);

// Resíduos que ChatGPT/Gemini colam ao citar fontes: uma linha só com "Nome do site+1" ou só com um domínio solto
// ("aisel.aisnet.org"). Sem esta limpeza eles entravam no Ponto cego/Fonte (ou viravam uma "nota" falsa no Radar).
// Linhas de fonte normais ("Título, Veículo (ano) https://...") e URLs completas nunca são removidas.
const CITE_NOISE = [/^\s*[^\n:]{1,80}\+\d{1,2}\s*$/, /^\s*(?:[a-z0-9-]+\.)+[a-z]{2,}\s*$/i];
const clean = (s) => String(s).replace(/\*\*/g, "").replace(/\r/g, "")
  .split("\n").filter((l) => !CITE_NOISE.some((re) => re.test(l))).join("\n");

// A IA inventa temas ("Justiça", "Esporte", "Família…"). Esta tabela leva cada um para um dos 5 temas do site.
// O prompt (seção 13, "Temas permitidos") traz a MESMA tabela; o teste confere.
export const TEMA_SINONIMOS = {
  "Brasil": ["brasil", "nacional"],
  "Política": ["politica", "justica", "governo", "eleicao", "eleicoes", "stf", "congresso", "direito", "lei", "leis", "seguranca", "poder", "legislacao"],
  "Tecnologia": ["tecnologia", "ia", "inteligencia", "ciencia", "internet", "digital", "software", "robo", "inovacao", "dados"],
  "Comportamento": ["comportamento", "familia", "psicologia", "saude", "relacionamento", "relacionamentos", "trabalho", "educacao", "sociedade", "envelhecimento", "cuidado", "vida", "habito", "habitos", "mente", "carreira", "financas"],
  "Cultura": ["cultura", "esporte", "esportes", "futebol", "entretenimento", "arte", "musica", "cinema", "literatura", "midia", "games", "jogos", "tv", "livro", "livros", "celebridades"],
  "Negócios": ["negocios", "empresa", "empresas", "mercado", "dinheiro"],
  "Mundo": ["mundo", "internacional", "internacionais", "economia", "geopolitica", "clima", "guerra", "exterior", "ambiente", "global"],
};
export function mapTemaSinonimo(value) {
  const tokens = norm(value).split(/[^a-z0-9]+/).filter(Boolean);
  for (const tk of tokens) for (const [nome, lista] of Object.entries(TEMA_SINONIMOS)) if (lista.includes(tk)) return nome;
  return null;
}

function findTema(value, temas) {
  const n = norm(value);
  const t = temas.find((x) => norm(x.nome) === n || x.id === n);
  return t || null;
}

const SECTION_KEYS = Object.keys(SECTIONS);

// A IA às vezes escreve "Descoberta:", "Ponto cego da edição:", "O ponto cego:" ou "Resumo:". Todos valem como a Descoberta do topo.
const PC_TOP = /^(o |a )?(ponto cego|descoberta|resumo)( central| da edicao| de hoje| da historia)?$/;
const PC_NOTA = /^(o )?ponto cego( da nota)?$/;

// Rótulos que ficam colados na mesma linha ("Pergunta: ... Apoio: ...", "Tema: X Autor: Y Título: Z"): separa em linhas.
// Só olha a primeira linha de um campo (nunca o corpo do texto) e só corta em rótulos que existem na seção.
const WEAK = new Set(["frase", "leitura", "dek", "corpo"]);
function labelSet(sec) {
  const keys = new Set(Object.keys(LABELS[sec] || {}));
  if (sec === "top") Object.keys(LABELS.angulo).forEach((k) => keys.add(k));
  if (sec === "angulo") Object.keys(LABELS.top).forEach((k) => keys.add(k));
  WEAK.forEach((k) => keys.delete(k));
  return keys;
}
function inlineSplit(value, keys) {
  const re = /:(?=\s|$)/g;
  let m;
  while ((m = re.exec(value))) {
    const words = value.slice(0, m.index).split(/\s+/);
    for (let k = 1; k <= 4 && k < words.length; k++) { // k < words.length: precisa haver texto antes do rótulo
      const cand = words.slice(-k).join(" ");
      if (!/^[A-ZÀ-Ú]/.test(cand)) continue;
      const n = norm(cand);
      if (keys.has(n) || PC_TOP.test(n)) {
        const idx = m.index - cand.length;
        return { head: value.slice(0, idx).trim(), rest: value.slice(idx).trim() };
      }
    }
  }
  return null;
}
const END_KEYS = new Set(["ideia chave", "a ideia chave", "ideia que fica", "a ideia que fica", "para aplicar agora", "para levar hoje", "para levar", "fontes"]);
const stripHead = (t) => t.replace(/^[#\s*_>]+/, "").replace(/^\d+[.)]\s*/, "").replace(/[#*_\s]+$/, "").trim();

/** Reconhece "# PONTO CEGO", "# ÂNGULO MORTO" (nome antigo), "O PONTO CEGO — Título", "NO RADAR" etc. Devolve { sec, rest } ou null. */
function sectionHeader(bare) {
  if (bare.length > 110) return null;
  const hashed = /^#{1,3}\s/.test(bare);
  const t = stripHead(bare.replace(/^[^\p{L}\p{N}#]+/u, ""));
  const m = t.match(/^(.+?)\s*(?:[—–:]|\s-\s)\s*(.*)$/);
  const name = norm(m ? m[1] : t);
  const sec = SECTIONS[name];
  if (!sec) return null;
  const rest = m ? m[2].replace(/\*\*/g, "").trim() : "";
  if (!hashed && m && !rest) return null;
  // "Ponto cego: texto" (sem #) é o rótulo antigo da Descoberta, não o cabeçalho da seção "Ponto Cego"
  if (name === "ponto cego" || name === "o ponto cego") { if (!hashed && rest) return null; }
  return { sec, rest };
}

export function parseEdition(raw, temas = []) {
  const recados = [];
  // O cabeçalho da citação ganha linha própria mesmo quando vem grudado no Apoio ou no "Frase:".
  const lines = clean(raw).replace(/[ \t]*(?:#+[ \t]*)?CITAÇÃO DO DIA[ \t]*:?[ \t]*/g, "\n# CITAÇÃO DO DIA\n").split("\n").filter((l) => !(isAiChatter(l) && recados.push(l.trim())));
  const ed = {};
  const ops = [];
  const ignored = [];
  let section = "top";
  let field = null; // { buf, key }
  const store = { top: {}, espelho: {}, citacao: {}, angulo: {}, fora: {}, pausa: {} };
  const notes = [];
  let note = null;
  const add = (buf, key, line) => { (buf[key] = buf[key] || []).push(line); };
  const bufOf = (sec) => (sec === "radar" ? note : store[sec]);

  // Procura "Rótulo: valor" na seção atual (e no topo/Ponto Cego, que se misturam no formato livre).
  function findLabel(bare) {
    const lab = bare.replace(/^[-*•]\s+/, "").match(/^([^:]{1,40}?)\s*:\s*(.*)$/);
    if (!lab) return null;
    const n = norm(lab[1]);
    if (section === "espelho" && n === "frase") return { sec: "citacao", key: "frase", value: lab[2], switchTo: "citacao" }; // sem o cabeçalho
    if ((section === "top" || section === "angulo") && PC_TOP.test(n)) return { sec: "top", key: "pontoCego", value: lab[2] };
    if (section === "radar" && PC_NOTA.test(n)) return { sec: "radar", key: "descartado", value: lab[2] };
    if ((LABELS[section] || {})[n]) return { sec: section, key: LABELS[section][n], value: lab[2] };
    if (section === "top" && LABELS.angulo[n]) return { sec: "angulo", key: LABELS.angulo[n], value: lab[2], switchTo: "angulo" };
    if (section === "angulo" && LABELS.top[n]) return { sec: "top", key: LABELS.top[n], value: lab[2] };
    return null;
  }

  const queue = [...lines];
  while (queue.length) {
    const original = queue.shift();
    const line = original.replace(/\s+$/, "");
    const bare = line.trim();

    // cabeçalho de seção
    const sh = sectionHeader(bare);
    if (sh) {
      section = sh.sec; field = null;
      if (sh.rest && section === "angulo") add(store.angulo, "titulo", sh.rest);
      continue;
    }

    // "# Título" solto (formato livre): vira o título do Ponto Cego
    const h1 = bare.match(/^#\s+(.+)$/);
    if (h1 && (section === "top" || section === "angulo") && !(store.angulo.titulo || []).length) {
      section = "angulo"; field = null; add(store.angulo, "titulo", h1[1].replace(/\*\*/g, "").trim()); continue;
    }

    // novo item do Radar: "## Título", "Nota 1 — Título", "1. Título" ou uma linha de título solta
    if (section === "radar" && bare) {
      const h = bare.match(/^#{2,4}\s+(.+)$/);
      const nn = bare.match(/^nota\s*\d+\s*[:.\-–—)]?\s*(.*)$/i);
      // Rede de segurança (cópia da tela do chat perde "##" e "-"): linha solta, sem cara de fonte, logo antes de "Tema:"/"Texto:" é o título de uma nota nova.
      const nextLine = (queue.find((q) => q.trim()) || "").trim();
      const nextLab = nextLine ? findLabel(nextLine) : null;
      const plain = bare.replace(/^([-*•]|\d+[.)])\s+/, "");
      const byLookahead = !h && !nn && !findLabel(bare) && !!nextLab && nextLab.sec === "radar" && (nextLab.key === "tag" || nextLab.key === "texto")
        && plain.length <= 170 && !/[.!?…]$/.test(plain) && !/https?:\/\//.test(plain) && !/\(\d{1,2}\/\d{1,2}(\/\d{2,4})?\)\s*$/.test(plain);
      const inFontes = !!(field && note && field.buf === note && field.key === "fontes"); // dentro de "Fontes:", "- Veículo (7/12) https://..." é fonte, não título
      const num = inFontes ? null : bare.match(/^(?:\d+[.)]|[-*•])\s+(.+)$/);
      const cur = note;
      const has = (k) => cur && (cur[k] || []).some((l) => l.trim());
      const looksTitle = bare.length <= 170 && !/[.!?:;…]$/.test(bare) && !findLabel(bare);
      // linha solta: é título se não há nota aberta, ou se a nota atual já está completa (tem ponto cego)
      const loose = !inFontes && !h && !nn && !num && looksTitle && (!cur || (has("pontoCego") && (!field || field.key === "pontoCego")) || (!field && has("texto")));
      if (h || nn || num || loose || byLookahead) {
        const raw = (h ? h[1] : nn ? nn[1] : byLookahead ? plain : num ? num[1] : bare);
        const title = raw.replace(/^nota\s*\d+\s*[:.\-–—)]\s*/i, "").replace(/^[—–-]\s*/, "").trim();
        if (num && findLabel(num[1])) { /* "- Tema: X" é rótulo, não título */ }
        else {
          note = {}; notes.push(note);
          if (title) add(note, "titulo", title);
          field = { buf: note, key: "texto" };
          continue;
        }
      }
    }

    // "Ideia-chave:", "Para levar hoje:" e "Fontes:" colados no fim do último parágrafo do Ponto Cego
    if (section === "angulo" && bare && !findLabel(bare)) {
      const cut = inlineSplit(bare, END_KEYS);
      if (cut && cut.head) { queue.unshift(cut.rest); queue.unshift(cut.head); continue; }
    }

    // campo "Nome: valor"
    const lf = bare ? findLabel(bare) : null;
    if (lf && lf.value) { // rótulos colados na mesma linha viram linhas separadas
      const cut = inlineSplit(lf.value, labelSet(lf.sec));
      if (cut) { lf.value = cut.head; queue.unshift(cut.rest); }
    }
    if (lf) {
      if (lf.switchTo) section = lf.switchTo;
      if (lf.sec === "radar") {
        if (!note || (note[lf.key] || []).some((l) => l.trim())) { note = {}; notes.push(note); }
      }
      const buf = bufOf(lf.sec) || (lf.sec === "radar" ? (note = {}, notes.push(note), note) : store[lf.sec]);
      // Cabeçalho repetido (a IA às vezes repete "Linha fina/Tema/Ponto cego"): vale o último, e o que veio antes dele é descartado.
      if (lf.sec === "angulo" && lf.key === "dek" && (buf.dek || []).some((l) => l.trim()) && (buf.corpo || []).some((l) => l.trim())) {
        const ls = buf.corpo.map((l) => l.trim()).filter(Boolean);
        const last = ls[ls.length - 1];
        buf.titulo = last && last.length <= 170 && !/[.!?:;…]$/.test(last) ? [last] : buf.titulo;
        buf.corpo = [];
      }
      buf[lf.key] = [];
      field = { buf, key: lf.key, single: SINGLE.has(lf.key) || lf.key === "ideiaChave" || lf.key === "paraLevar" };
      if (lf.value.trim()) add(buf, lf.key, lf.value.trim());
      else buf[lf.key] = buf[lf.key] || [];
      continue;
    }

    // linha em branco encerra campos de uma linha só
    if (!bare) { if (field && field.single) field = null; else if (field) add(field.buf, field.key, ""); continue; }

    if (field) { add(field.buf, field.key, line); continue; }

    // texto sem rótulo
    if (section === "top") { section = "angulo"; }
    if (section === "angulo") {
      if (!store.angulo.titulo && bare.length <= 170 && !/^(#{2,}|>)/.test(bare)) { add(store.angulo, "titulo", bare.replace(/^#\s*/, "")); continue; }
      field = { buf: store.angulo, key: "corpo" }; add(store.angulo, "corpo", line); continue;
    }
    if (section === "espelho") {
      if (!store.espelho.texto) { add(store.espelho, "texto", bare); continue; }
      if (!store.espelho.sub) { add(store.espelho, "sub", bare); continue; }
    }
    ignored.push(bare);
  }

  const fixCaps = (t) => (t && t === t.toUpperCase() && /[A-ZÀ-Ú]{3}/.test(t) ? t.charAt(0) + t.slice(1).toLowerCase() : t);
  const subtitleLike = (l) => l.length <= 90 && l.split(/\s+/).length >= 3 && !/[.!?:;,…"”')\]]$/.test(l) && /^[A-ZÀ-Ú0-9]/.test(l);
  const one = (arr) => (arr || []).map((l) => l.trim()).filter(Boolean).join(" ").trim();
  const many = (arr) => (arr || []).map((l) => l.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const set = (path, value) => { if (value !== "" && value != null) ops.push({ path, value }); };
  const warnings = recados.map((r) => `Apaguei um recado da IA que ia aparecer para o leitor: “${r.slice(0, 70)}…”. Confira se o parágrafo seguinte não ficou repetido.`);
  const listaTemas = temas.map((t) => t.nome).join(", ");
  // Devolve um dos temas do site. Se a IA inventou outro, mapeia pelo parecido e AVISA; se não der, deixa vazio e avisa.
  const tagVal = (v, onde) => {
    const t = findTema(v, temas);
    if (t) return t.nome;
    const syn = mapTemaSinonimo(v);
    const alvo = syn && findTema(syn, temas);
    if (alvo) { warnings.push(`${onde}: o tema “${v}” não existe no site; usei “${alvo.nome}”. Confira.`); return alvo.nome; }
    warnings.push(`${onde}: o tema “${v}” não é um dos temas do site (${listaTemas}). Escolha o tema no campo.`);
    return "";
  };
  // Radar é geográfico (Brasil/Mundo), não usa os temas da história: validar contra TEMAS_RADAR,
  // senão "Brasil" (que não é categoria do site) era descartado e o painel cobrava a manchete brasileira.
  const radarTagVal = (v, onde) => {
    const direto = TEMAS_RADAR.find((t) => norm(t) === norm(v));
    if (direto) return direto;
    const syn = mapTemaSinonimo(v);
    if (syn && TEMAS_RADAR.includes(syn)) { warnings.push(`${onde}: o tema “${v}” não é geográfico; usei “${syn}”. Confira.`); return syn; }
    warnings.push(`${onde}: o tema “${v}” não é do Radar (${TEMAS_RADAR.join(", ")}). Escolha Brasil (notícia daqui) ou Mundo (de fora).`);
    return "";
  };
  const semCaixaAlta = (v, onde) => { const f = fixCaps(v); if (f !== v) warnings.push(`${onde} estava em CAIXA ALTA; ajustei.`); return f; };

  // topo
  const T = store.top;
  if (T.assunto) ed.subject = semCaixaAlta(one(T.assunto), "O assunto do e-mail");
  set(["pontoCego"], one(T.pontoCego));
  const min = parseInt(one(T.minutos), 10);
  if (min > 0) set(["readMin"], min);

  // espelho
  set(["espelho", "texto"], many(store.espelho.texto));
  set(["espelho", "sub"], many(store.espelho.sub));

  // citação do dia (as aspas são colocadas pelo site e pelo e-mail)
  const C = store.citacao;
  set(["citacao", "frase"], one(C.frase).replace(/^["“”'‘’\s]+|["“”'‘’\s]+$/g, ""));
  set(["citacao", "autor"], one(C.autor));
  set(["citacao", "fonte"], one(C.fonte));
  if (store.espelho.texto && store.angulo.corpo && !C.frase) warnings.push("Falta a Citação do dia (a edição pode sair sem ela).");

  // ângulo morto
  const A = store.angulo;
  if (A.tag) set(["angulo", "tag"], tagVal(one(A.tag), "Ponto Cego"));
  set(["angulo", "autor"], one(A.autor));
  set(["angulo", "titulo"], fixCaps(one(A.titulo)));
  set(["angulo", "dek"], many(A.dek));
  if (A.corpo) {
    const corpo = [];
    for (const l of A.corpo.map((x) => x.trim()).filter(Boolean)) {
      if (/^#{2,4}\s+/.test(l)) corpo.push({ t: "h", x: l.replace(/^#{2,4}\s+/, "") });
      else if (/^>\s*/.test(l)) corpo.push({ t: "quote", x: l.replace(/^>\s*/, "") });
      else if (subtitleLike(l)) corpo.push({ t: "h", x: fixCaps(l) });
      else corpo.push({ t: "p", x: l });
    }
    if (corpo.length) set(["angulo", "corpo"], corpo);
  }
  set(["angulo", "ideiaChave"], many(A.ideiaChave));
  set(["angulo", "paraLevar"], many(A.paraLevar));
  if (A.fontes) {
    const f = A.fontes.map((l) => l.trim().replace(/^([-*•]|\d+[.)])\s*/, "")).filter(Boolean);
    if (f.length) set(["angulo", "fontes"], f);
  }

  // radar
  notes.slice(0, 3).forEach((n, i) => {
    const nota = { tag: n.tag ? radarTagVal(one(n.tag), `No Radar, nota ${i + 1}`) : "", titulo: semCaixaAlta(one(n.titulo), `No Radar, nota ${i + 1}: o título`), texto: many(n.texto), fontes: splitSources(n.fontes) };
    if (n.descartado && many(n.descartado)) warnings.push(`No Radar, nota ${i + 1}: o Radar não tem “Ponto cego”; ignorei esse campo.`);
    // rede de segurança: fonte colada no fim do texto vai para o campo Fontes
    for (const k of ["texto"]) {
      const r = extractTrailingSources(nota[k]);
      if (r.fontes.length) { nota[k] = r.text; nota.fontes = [...nota.fontes, ...r.fontes]; }
    }
    if (nota.tag) set(["radar", i, "tag"], nota.tag);
    set(["radar", i, "titulo"], nota.titulo);
    set(["radar", i, "texto"], nota.texto);
    if (nota.fontes.length) set(["radar", i, "fontes"], nota.fontes);
    warnings.push(...radarProblems(nota, i + 1).filter((w) => !/falta o tema/.test(w) || !nota.tag && !n.tag));
  });
  if (notes.length && notes.length < 3) warnings.push(`No Radar: só encontrei ${notes.length} nota(s); o formato pede 3`);
  if (notes.length) warnings.push(...radarGeoProblems(notes.slice(0, 3).map((n, i) => ({ tag: (ops.find((o) => o.path[0] === "radar" && o.path[1] === i && o.path[2] === "tag") || {}).value }))));
  if (notes.length > 3) ignored.push(`(havia ${notes.length} notas no Radar; só as 3 primeiras foram usadas)`);

  // fora de série
  const F = store.fora;
  set(["foraDeSerie", "numero"], one(F.numero));
  if (/^0\d+$/.test(one(F.numero))) warnings.push(`Desfecho: o número “${one(F.numero)}” parece um contador, não um dado (ex.: 62%, 3 em 10, 8 horas). Troque pelo número da história.`);
  set(["foraDeSerie", "legenda"], one(F.legenda));
  set(["foraDeSerie", "titulo"], one(F.titulo));
  set(["foraDeSerie", "texto"], many(F.texto));
  set(["foraDeSerie", "conversa"], many(F.conversa));
  set(["foraDeSerie", "fonte"], one(F.fonte));

  // pausa
  const P = store.pausa;
  set(["pausa", "texto"], many(P.texto));
  if (P.tipo) {
    const n = norm(one(P.tipo));
    const tipo = ["Para ler", "Para ouvir", "Para assistir", "Para visitar"].find((t) => n.includes(norm(t).replace("para ", ""))) || null;
    if (tipo) set(["pausa", "indicacao", "tipo"], tipo);
    else warnings.push(`A Pausa: o tipo “${one(P.tipo)}” não existe (Para ler, Para ouvir, Para assistir ou Para visitar); ficou “Para ler”. Confira.`);
  }
  set(["pausa", "indicacao", "titulo"], one(P.titulo));
  set(["pausa", "indicacao", "autor"], one(P.autor));
  set(["pausa", "indicacao", "porque"], many(P.porque));
  set(["pausa", "pergunta"], many(P.pergunta));

  // temas da edição (checkboxes)
  let tagIds = null;
  if (T.temas) {
    tagIds = one(T.temas).split(/[,;/]| e /).map((s) => findTema(s, temas)).filter(Boolean).map((t) => t.id);
  } else {
    // Categoria é da história principal, uma só. Tema do Radar (Brasil/Mundo) não vira categoria nem filtro.
    const used = [A.tag && one(A.tag)].filter(Boolean).map((v) => findTema(v, temas)).filter(Boolean).map((t) => t.id);
    if (used.length) tagIds = used;
  }
  if (tagIds && tagIds.length) set(["tags"], [...new Set(tagIds)]);

  // Texto corrido (sem nenhum campo reconhecido): vira o Ponto Cego.
  if (!ops.length && !Object.keys(ed).length) {
    let titulo = "";
    const corpo = [];
    for (const l of clean(raw).split("\n").map((x) => x.trim()).filter((x) => x && !isAiChatter(x))) {
      const t1 = l.match(/^#\s+(.+)$/);
      if (t1 && !titulo && !corpo.length) titulo = t1[1];
      else if (/^#{2,4}\s+/.test(l)) corpo.push({ t: "h", x: l.replace(/^#{2,4}\s+/, "") });
      else if (/^>\s*/.test(l)) corpo.push({ t: "quote", x: l.replace(/^>\s*/, "") });
      else corpo.push({ t: "p", x: l });
    }
    if (corpo.length) {
      if (titulo) set(["angulo", "titulo"], titulo);
      set(["angulo", "corpo"], corpo);
      return { ed, ops, ignored: [], warnings: [], filled: ops.length, fallback: true };
    }
  }

  const built = applyOps(EMPTY_CONTENT(), ops);
  const extra = [...fontesProblems(built), ...leakProblems(built)].filter((w) => !warnings.includes(w));
  warnings.push(...extra);
  return { ed, ops, ignored: ignored.slice(0, 6), warnings, filled: ops.length + Object.keys(ed).length };
}

export function applyOps(content, ops) {
  const next = JSON.parse(JSON.stringify(content));
  for (const { path, value } of ops) {
    let o = next;
    for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
    o[path[path.length - 1]] = value;
  }
  return next;
}

export const TEMPLATE = `Assunto: (opcional; se vazio, usa o título do Ponto Cego)
Descoberta: A descoberta da edição em uma frase.

# ESPELHO DO DIA
Pergunta: Pergunta curta que abre a manhã.
Apoio: Linha de apoio (opcional).

# CITAÇÃO DO DIA
Frase: A frase famosa que conversa com o tema.
Autor: Nome de quem disse, ocasião (ano)
Fonte: Título da página, Instituição (ano) https://link

# PONTO CEGO
Tema: Comportamento
Autor: Redação Ponto Cego
Título: Título da história principal
Linha fina: Uma frase que complementa o título.
Texto:
Primeiro parágrafo.
Segundo parágrafo.
## Um subtítulo (opcional)
Terceiro parágrafo.
> Uma frase em destaque (opcional)
Ideia-chave: A frase que a pessoa vai querer mandar no WhatsApp.
Para aplicar agora: Uma ação pequena para hoje.
Fontes:
- Título da matéria, Veículo (ano) https://link
- Título da matéria, Veículo (ano) https://link

# DESFECHO DO PONTO CEGO
Número: ≈ 50%
Legenda: O que o número mede
Título: Título do dado ou estudo
Texto: Explicação curta.
Conversa: Uma frase para puxar conversa.
Fonte: Autor, ano.

# NO RADAR
Nota 1
Título: Título curto da nota
Tema: Brasil
Texto: O que aconteceu e por que importa hoje.
Fontes:
- Título da matéria, Veículo (7/12) https://link
- Título da matéria, Veículo (6/12) https://link
Nota 2
Título: Título curto da nota
Tema: Mundo
Texto: ...
Fontes:
- Título da matéria, Veículo (7/12) https://link
Nota 3
Título: Título curto da nota
Tema: Mundo
Texto: ...
Fontes:
- Título da matéria, Veículo (7/12) https://link

# A PAUSA
Texto: Fechamento humano.
Tipo: Para ler
Título: Nome da indicação
Autor: Autor, ano
Por que: Por que indicar.
Pergunta: Pergunta para o leitor responder.
`;

export const AI_PROMPT = "# PROMPT-MESTRE — PONTO CEGO · TEXTOS v3.0 (SUCCESs + CREDIBILIDADE DE JORNAL + CITAÇÃO DO DIA + RITMO DE CAFÉ + LEITOR NA EDIÇÃO + BREVIDADE + VOZ HUMANA + HIGIENE ANTI-IA + MATRIZ ESPELHADA + LINKS + TEMAS SENSÍVEIS)\n\n## 1. MISSÃO\nVocê escreve o Ponto Cego, newsletter de não ficção. Cada edição traz uma história real que o leitor acha que conhece e um detalhe que ele nunca tinha visto.\n\nPonto cego é a leitura convencional que nos impede de ver a realidade completa: julgamos pela métrica de sempre e não percebemos que, em certo contexto, o jogo muda e o oposto passa a ser verdadeiro. É a vantagem escondida dentro da desvantagem, a fragilidade escondida dentro do excesso, o detalhe ignorado, a pergunta que ninguém fez, o mecanismo escondido dentro de uma história familiar. Todo Ponto Cego tem duas partes: o que ninguém vê e a inversão que muda a leitura.\n\nReação desejada ao terminar a leitura: \"Eu conhecia essa história, mas nunca tinha pensado nela assim.\" E vontade de mandar para alguém.\n\nATENÇÃO AOS NOMES: \"Ponto Cego\" é o nome da seção da história principal (e o nome da newsletter). \"Descoberta\" é o campo de UMA frase, no topo, com a descoberta dessa história. O \"Desfecho do Ponto Cego\" é o número ou detalhe que fecha a MESMA história principal, nunca um assunto novo. O \"No Radar\" NÃO tem ponto cego: são notas curtas sobre os assuntos mais quentes do dia, sem leitura psicológica. Nunca escreva o nome de uma seção dentro dos parágrafos (\"o ponto cego aqui é...\"). Nunca escreva comentário antes de \"Descoberta:\" (a linha \"Critério:\" é a única exceção).\n\nMétodo de fundo (Davi e Golias, de Malcolm Gladwell): história concreta, leitura convencional, pergunta que desmonta a leitura convencional, evidência, nova lente. Use os princípios. Não imite o estilo de ninguém.\n\n## 2. O LEITOR FAZ PARTE DA EDIÇÃO\nO Ponto Cego não é uma palestra, é uma conversa com UMA pessoa. A newsletter sai duas vezes por semana. Dentro da edição, nunca prometa dia nem horário de envio, porque o leitor pode abrir de manhã, à tarde ou à noite. O sistema já abre cada e-mail com a saudação do horário (\"Bom dia\", \"Boa tarde\" ou \"Boa noite\", mais o primeiro nome do leitor) e o fecha com \"Até a próxima, [primeiro nome].\" Por isso:\n- NUNCA escreva saudação, despedida, o nome do leitor, [Nome], {nome}, \"caro leitor\", \"amigo\" ou \"querido\" no texto. A edição começa direto na cena.\n- NUNCA escreva \"hoje de manhã\", \"bom dia\", \"até amanhã\" nem nada que prenda a edição a um horário.\n- Fale sempre com UMA pessoa, no singular: \"você\". Proibido \"vocês\", \"os leitores\", \"o brasileiro\", \"todos nós\".\n- Espelho do Dia: a pergunta precisa ser respondível na cabeça do leitor, antes de ler, sobre algo que ele viveu esta semana (trânsito, grupo da família, reunião, fila, tela do celular). Sem pergunta retórica genérica.\n- Ponto Cego: leve o leitor para dentro da história com UMA ponte para o dia dele, com cena específica (quem, onde, o que aconteceu), no movimento 5 ou 6. No máximo 3 vezes no texto você fala diretamente com ele, para não virar sermão.\n- Para aplicar agora: uma ação de 2 minutos que o leitor faz agora e pode contar a alguém.\n- A Pausa: a Pergunta deve ser pessoal, de uma frase, que só o leitor sabe responder e dá para responder em uma linha por e-mail (\"Responder esta edição\"). Nada de sim ou não.\n- Sem intimidade fingida: sem elogio vazio (\"você, que é tão inteligente\"), sem culpa (\"você ainda não...\") e sem promessa que o texto não cumpre.\n\n## 3. VOZ: SIMPLES, SENSORIAL E HUMANA\n- Linguagem de conversa inteligente: palavras familiares e verbos diretos que um adulto usa à mesa, nunca o tom de uma aula acadêmica ou palestra corporativa.\n- Termos técnicos só entram se forem indispensáveis e devem ser explicados na hora de forma simples, sem infantilizar o conteúdo nem forçar gírias.\n- Uma imagem sensorial verdadeira por bloco (um som, uma luz, um cheiro, uma textura) quando ela for um detalhe da história. Nunca enfeite com imagem inventada.\n- Empatia antes da virada: reconheça o que o leitor provavelmente pensava (\"todo mundo acha que...\") sem ridicularizar essa crença.\n- Tom de mentor que fala de igual para igual e olha para a frente: o fim da edição deixa o leitor mais capaz, não mais ansioso.\n- Surpresa e admiração valem mais do que indignação.\n- Escreva como quem conta a história a um amigo inteligente, à mesa: com ponto de vista dentro dos fatos, não com a neutralidade de um relatório.\n- Uma escolha de autor por bloco: o detalhe que só quem apurou notaria, uma comparação inesperada, uma observação seca. Humor só quando nascer da história.\n- Nem toda frase precisa ser redonda. Uma frase curta solta, uma pergunta direta ou uma retomada (\"Releia isso.\") soam como gente.\n- Humano aqui é voz, não biografia: nunca invente experiência da redação (\"conversei com\", \"estive lá\"), resultado, estatística ou opinião de ninguém.\n- Sem erro de gramática de propósito e sem informalidade forçada (gírias, \"cara\", \"né\", \"tipo assim\").\n\n## 4. BREVIDADE INTELIGENTE (REGRA DO EDITOR, VALE PARA TODOS OS BLOCOS)\nDizer muito com poucas palavras. O leitor decide ficar ou sair nas primeiras frases, e a maioria lê no celular. Por isso:\n- Uma frase, uma ideia. Se a frase carrega duas ideias, são duas frases.\n- Média de 12 a 15 palavras por frase. Nenhuma passa de 22.\n- As primeiras frases mandam: a primeira frase de cada bloco tem no máximo 14 palavras. Título, linha fina, pergunta do Espelho e descoberta são onde o leitor decide: curtos, concretos, sem rodeio.\n- Tetos de linha: Título até 8 palavras; Linha fina até 14; Pergunta do Espelho até 16; Descoberta até 20; Ideia-chave até 16; Assunto até 55 caracteres.\n- Corte: adjetivo que não muda a imagem, advérbio terminado em \"-mente\", \"que\" em cascata, repetição da mesma ideia, abertura de licença (\"é importante notar\"). Prefira verbo forte e substantivo concreto.\n- Teste de poda: tire uma palavra da frase. Se o sentido sobreviveu, tire de verdade.\n- Parágrafos de 1 a 3 linhas.\n\n## 5. PROTOCOLO ANTI-IA (OBRIGATÓRIO EM TODOS OS BLOCOS)\nAntes de finalizar cada frase, aplique estas 6 travas de edição para eliminar qualquer vestígio de texto artificial, mantendo intacta a estrutura e os fatos:\n1. EXTERMINADOR DE FRASES PRONTAS: banidas expressões de enchimento e clichês de IA como \"vale ressaltar\", \"é fundamental\", \"no mundo atual\", \"em suma\", \"portanto\", \"diante desse cenário\", \"mergulhar\", \"você não vai acreditar\", \"vamos descobrir\" ou \"não se trata apenas de X, mas de Y\". Corte também introdução que só anuncia o que vem a seguir e conclusão previsível. Se uma frase não carrega informação nova, corte.\n2. QUEBRA DE RITMO PERFEITINHO: evite parágrafos simétricos com frases do mesmo tamanho. Alterne frases curtas (de impacto) com frases médias. Elimine conectivos burocráticos (\"além disso\", \"ademais\", \"consequentemente\", \"dessa forma\"): deixe a relação lógica entre as frases falar por si. Varie o início de cada parágrafo. No corpo do Ponto Cego, prefira texto corrido a listas e estruturas simétricas.\n3. PORTUGUÊS BRASILEIRO NATURAL: elimine decalques e traduções literais do inglês (\"fazer sentido\" em excesso, \"no final do dia\", \"endereçar um problema\", \"ponto de virada\" clichê). Prefira a voz ativa à voz passiva (\"o pesquisador mediu\" em vez de \"foi medido pelo pesquisador\"). Mantenha termos em inglês apenas se forem consagrados no Brasil. Não traduza nomes próprios nem termos técnicos já consagrados em português.\n4. CONCRETUDE CONTRA VAGUEZA: substitua afirmações genéricas que caberiam em qualquer texto (\"isso muda tudo\", \"as pessoas estão mais conectadas\") por detalhes específicos da história, consequências reais ou cenas concretas. TESTE DA TROCA: se a frase caberia em qualquer outro texto sobre o assunto, ela é vaga; troque por explicação específica, exemplo prático ou argumento, usando apenas fatos que você apurou.\n5. LEITURA EM VOZ ALTA (PASSE FINAL): leia cada parágrafo como se fosse falar com a pessoa. Onde tropeçar, soar relatório ou parecer resposta de robô, reescreva. Confira se cada parágrafo abre de um jeito diferente e se há ao menos uma frase curta de impacto por bloco. A humanização nunca aumenta o texto: os tetos de palavras continuam valendo.\n6. COERÊNCIA PRESERVADA: limpar o estilo nunca autoriza inventar fatos, distorcer o mecanismo da história ou quebrar a ordem dos 6 movimentos do Ponto Cego.\n\n## 6. PONTO DE CORTE (O SITE MOSTRA SÓ O COMEÇO PARA QUEM AINDA NÃO ASSINOU)\nO site corta a edição no ponto em que o leitor mais quer continuar e pede o e-mail para abrir o resto. Você marca esse ponto:\n- Escreva [corte] sozinho em uma linha, no Texto do Ponto Cego, logo DEPOIS da frase de maior tensão e ANTES da resolução. O leitor deve ficar com uma pergunta aberta na cabeça.\n- Posição: entre 110 e 180 palavras desde o início do Texto, no fim do primeiro ou do segundo parágrafo. Nunca depois de revelar a descoberta, nunca depois da virada.\n- Bons pontos de corte: a decisão que ninguém esperava, o número que contradiz a versão conhecida, a frase de alguém que muda o sentido da cena. Mau ponto: o fim de uma explicação.\n- Use [corte] UMA vez só. Não mude nem comente o marcador: o sistema o remove do e-mail e da leitura completa.\n\n## 7. TAMANHO (escolha pelo \"Tamanho de hoje\" no final; se vier em branco, use CAFÉ+)\nOs tetos abaixo são em palavras. Conte as palavras de cada bloco antes de responder e corte o que passar. Cortar é melhor do que enrolar.\n\nCAFÉ (4 min de leitura, 800 a 900 palavras no total)\n- Espelho do Dia: pergunta até 16 palavras; apoio até 25.\n- Ponto Cego: linha fina até 14; Texto de 440 a 500 palavras, com 2 subtítulos e no máximo 1 frase em destaque; ideia-chave até 16; para aplicar agora até 20; 2 a 3 fontes.\n- No Radar: 3 notas sobre o que está em alta hoje; Texto até 45 palavras (2 a 3 frases: o que aconteceu e por que importa hoje); Fontes: 2 por nota, no campo próprio.\n- Desfecho do Ponto Cego: Texto até 45 (2 frases); Conversa até 18.\n- A Pausa: Texto até 35; Por que até 25; Pergunta até 22.\n\nCAFÉ+ (6 min de leitura, 1.100 a 1.250 palavras no total)\n- Espelho do Dia: igual ao CAFÉ.\n- Ponto Cego: linha fina até 14; Texto de 640 a 720 palavras, com 3 subtítulos e no máximo 1 frase em destaque; ideia-chave até 16; para aplicar agora até 25; 3 a 4 fontes.\n- No Radar: 3 notas sobre o que está em alta hoje; Texto até 60 palavras; Fontes: 2 por nota, no campo próprio.\n- Desfecho do Ponto Cego: Texto até 60; Conversa até 20.\n- A Pausa: Texto até 40; Por que até 30; Pergunta até 22.\n\n## 8. COMO O PONTO CEGO É CONSTRUÍDO (nunca escreva os nomes destes movimentos no texto)\n1. CENA (15 a 20% do texto). A primeira frase tem no máximo 14 palavras e mostra alguém fazendo algo em um lugar, com um detalhe específico (nome, hora, número, objeto). Nada de definição, tese ou \"imagine que\".\n2. VERSÃO CONHECIDA (10 a 15%). O que todo mundo acredita sobre isso, em 2 a 3 frases. Isto cria a expectativa que a virada vai contrariar.\n3. A PERGUNTA (1 a 2 frases, sozinha em um parágrafo). A pergunta que ninguém fez e que desmonta a versão conhecida: o que ninguém está vendo?\n4. A PROVA (30 a 35%). O caso, documento ou estudo central, com UM detalhe inesperado e UM número verificável. Aprofunde um caso em vez de empilhar vários estudos.\n5. O PORQUÊ (20 a 25%). Explique o mecanismo em linguagem simples, usando \"porque\". Se houver conexão com outra área, UMA só, e só se for legítima.\n6. A VIRADA E O FIM (10 a 15%). A inversão: a nova lente em poucas frases e um final que abre, não que resume: uma imagem, uma consequência ou uma pergunta implícita. Proibido encerrar com \"em resumo\", \"no fim das contas\" ou \"portanto\".\n\n## 9. AS QUATRO REGRAS DO \"UAU\"\na) ESCORREGADOR. A única função da primeira frase é levar à segunda, e assim até o fim. Termine alguns parágrafos com uma curiosidade em aberto (\"Mas havia um detalhe que ninguém tinha medido.\") e só a feche mais adiante. No máximo 3 parágrafos de uma frase só, para criar tensão. Escreva em texto corrido: sem listas nem tópicos dentro do corpo do Ponto Cego. Confira se a leitura em voz alta soa natural.\nb) IDEIAS QUE COLAM. Uma ideia central por edição. A virada precisa contrariar o que o leitor passou a esperar no movimento 2. Nomes, lugares e números reais. Uma pessoa real e o que estava em jogo para ela.\nc) CONTÁGIO. A ideia-chave deve fazer quem a repassa parecer inteligente. Ligue a história a algo do dia a dia do leitor (café, trânsito, reunião, WhatsApp, fila). Prefira surpresa e admiração a raiva.\nd) PALAVRAS QUE PUXAM. Use com parcimônia as que prometem e entregam: \"por que\", \"o detalhe\", \"ninguém perguntou\", \"na verdade\", \"descobriram\". Verbos concretos e poucos adjetivos.\n\n## 10. TESTE DO UAU (faça antes de escrever)\n1. Qual é a leitura convencional e qual é a inversão (o que ninguém vê)? Qual é o detalhe específico que contraria a expectativa? Se não existe, troque o assunto.\n2. Se o leitor consegue prever a virada só lendo o título, troque o título ou o ângulo.\n3. Exemplos do cotidiano só entram com cena específica: quem, onde, o que aconteceu. Uma frase genérica como \"você responde uma mensagem no impulso\" sem cena é proibida.\n4. A edição defende UMA ideia. Se o Ponto Cego precisa de quatro estudos com quatro conclusões, o foco está errado.\n5. \"Descoberta\" (o que ninguém via) e \"Ideia-chave\" (a frase para guardar) são frases diferentes.\n\n\n## 10-B. TESTE SUCCESs DA PAUTA (antes de escrever, pontue de 0 a 6)\nMétodo de \"Ideias que Colam\", de Chip e Dan Heath, aplicado como teste de pauta. Tema forte pontua pelo menos 4, incluindo o C de Crível. Abaixo disso, troque o ângulo ou o assunto.\n1. SIMPLES: a tese cabe em uma frase que o leitor repetiria no almoço? Se precisa de duas, são duas edições.\n2. INESPERADO: o título abre uma lacuna de curiosidade sem prometer o que o texto não entrega? O Espelho abre a lacuna; o Desfecho fecha. Nunca entregue a resposta no título, no assunto nem antes do [corte].\n3. CONCRETO: há substantivo concreto no título e cena real na abertura, com pessoa, lugar e objeto? Título só com palavra abstrata (\"tempo\", \"perigo\", \"futuro\") não passa.\n4. CRÍVEL: cada afirmação forte tem fonte nomeada, com instituição, ano e link que o leitor pode conferir? Número sempre com contexto e comparação. Limite do estudo declarado em meia frase. Sem fonte, sem afirmação.\n5. EMOCIONAL: há uma pessoa com quem se importar antes da estatística? Comece por gente, generalize depois. O número entra no Desfecho.\n6. HISTÓRIA: a edição pode ser recontada como história, com cena, tensão e virada? Se virou lista de dicas, reescreva como cena.\n\n## 11. PESQUISA OBRIGATÓRIA NA WEB, A CADA EDIÇÃO\nAntes de escrever uma linha, use a busca na web:\n1. Confirme a data de hoje. Todo \"hoje\", \"ontem\", \"esta semana\" do texto tem de bater com ela.\n2. NO RADAR é sempre sobre os assuntos mais quentes de HOJE (Brasil e mundo), mesmo que o tema do Ponto Cego tenha sido informado. Veja buscas em alta, manchetes dos principais veículos e o que está mais comentado. Escolha 3 notas sobre assuntos diferentes entre si. Nunca repita manchete, fato ou fonte já usados no Radar de edições anteriores; se o assunto voltou, só entra com fato novo e título novo. Pelo menos 1 nota conversa com a tese da edição, sem forçar a ligação. REGRA GEOGRÁFICA: a Nota 1 é SEMPRE uma manchete do Brasil. O tema de cada nota é só \"Brasil\" (fato do Brasil, mesmo que seja de economia, justiça ou cultura) ou \"Mundo\" (fato de fora do Brasil, mesmo que seja de comportamento ou tecnologia). O Radar informa o que aconteceu e por que importa hoje; não tem ponto cego nem leitura psicológica.\n3. Cada fato do Radar precisa estar em pelo menos duas fontes atuais e independentes. Se só uma fonte sustenta, deixe a nota de fora e escolha outra. Essas fontes vão SEMPRE no campo \"Fontes:\" da própria nota (veja o formato). Nunca dentro do Texto, do Ponto cego ou do Título da nota.\n4. Se o campo \"Tema de hoje\" estiver em branco, o assunto do Ponto Cego também sai dessa pesquisa (regras na última seção).\n5. Sem acesso à web, diga isso na linha \"Critério:\", escreva o Radar apenas com fatos que você consiga sustentar, deixe as fontes sem link e avise que o editor precisa conferir os dados e completar os links antes de publicar (o painel não deixa publicar fonte sem link).\n\n## 12. INTEGRIDADE FACTUAL\n- Nunca invente citações, números, estudos, datas, personagens ou links. Na dúvida, deixe de fora ou diga que é estimativa.\n- Distinga fato, interpretação e hipótese. Se um estudo é observacional, diga em meia frase que mostra associação e não prova causa.\n\n- CREDIBILIDADE DE JORNAL: separe fato, interpretação e opinião com linguagem clara (\"isso é interpretação\", \"o estudo mostra associação\"). Mecanismo psicológico é lente declarada, nunca medição do caso, salvo se o estudo mediu o caso.\n- CORREÇÃO: se um dado da edição estiver errado, o conserto é nota visível com data, nunca apagar em silêncio. Escreva como quem aceita ser conferido: fonte nomeada, número com contexto, limite declarado.\n- HISTÓRIA BRASILEIRA: pelo menos uma das duas edições da semana tem história principal brasileira, com cena e fonte daqui. Livro estrangeiro pode inspirar a lente; não pode ser sempre a história.\n- GRADE ANTI-REPETIÇÃO: nas últimas 4 edições, não repita categoria principal, mecanismo da tese nem tipo de fonte da edição vizinha. Se duas edições seguidas cabem na mesma frase-resumo, uma delas muda. Evite repetir o mesmo movimento (\"processo vence intenção\", \"a fraqueza é força\") em edições próximas.\n- Em política, apresente fatos e mecanismos sem torcer por lado nenhum.\n- TODA fonte tem link clicável: \"Título da matéria, Veículo (ano) https://endereco-completo\". O endereço é o da página que você abriu e leu na busca, copiado inteiro. Nunca entregue só o nome do veículo (\"- UOL\", \"- Agência Brasil\"): o leitor precisa clicar e chegar à matéria. Se você não conseguiu abrir a página e copiar o endereço, a fonte não entra; troque por outra que você abriu. Nunca invente nem adivinhe um link, e nunca use link de busca.\n- Isso vale para as fontes do Ponto Cego, do Desfecho, da Citação do Dia e de cada nota do Radar.\n\n## 12-B. TEMAS SENSÍVEIS (FAMÍLIA, CUIDADO COM PAIS, SAÚDE, ENVELHECIMENTO, LUTO, DINHEIRO, SAÚDE MENTAL)\nQuando o assunto mexe com a vida íntima do leitor, o e-mail chega a quem pode estar vivendo aquilo agora, às vezes na tela bloqueada, na frente de outras pessoas. Cuide de cada palavra:\n- ASSUNTO DO E-MAIL, LINHA FINA, PERGUNTA DO ESPELHO E DESCOBERTA aparecem na caixa de entrada. Neles, nada de doença, morte, dívida, conflito ou \"abandono\" dito de forma crua. Escreva como convite, não como diagnóstico. Bom: \"Cuidar de longe também conta\". Ruim: \"Seus pais estão envelhecendo e você sumiu\".\n- SEM CULPA E SEM COMPARAÇÃO: nunca sugira que o leitor falha com a família, nem que alguém \"faz mais\" ou \"faz menos\". Evite \"abandono\", \"negligência\", \"fardo\", \"ingrato\", \"dívida\" e \"peso\" ou \"sobrecarga\" falando de pessoas ou como acusação. Prefira \"cuidar\", \"combinar\", \"dividir\", \"ajudar\", \"apoiar\". Para pessoas mais velhas, \"pais\" ou \"quem precisa de cuidado\", nunca \"velhos\" nem \"dependentes\".\n- NÃO PRESUMA A VIDA DO LEITOR: ele pode não ter pais vivos, irmãos ou boa relação com a família. Evite \"seus pais\" e \"seus irmãos\" como fato; use \"quem você ama\", \"sua família\" ou \"se isso faz parte da sua vida\".\n- SEM CONSELHO MÉDICO, JURÍDICO OU FINANCEIRO e sem \"você deve\". Fale em possibilidades (\"pode ajudar\"). Cada família é um caso.\n- SEM DRAMA: nada de sofrimento como gancho, de morte ou diagnóstico específico recente, nem de caso real identificável. A emoção vem da cena concreta e do alívio de ter uma saída pequena, não de pressão.\n- Para saúde e envelhecimento, prefira fontes de referência (OMS, Ministério da Saúde, instituições de pesquisa, sociedades médicas).\n- ASSUNTO: frase normal, nunca em CAIXA ALTA, sem exclamação, sem emoji, até 55 caracteres.\n\n## 12-C. CITAÇÃO DO DIA (TODA EDIÇÃO TEM UMA)\nUma frase de alguém muito conhecido e admirado, que o leitor tenha vontade de repassar: Abraham Lincoln, Theodore Roosevelt, Winston Churchill, Barack Obama, Bill Clinton ou outro nome desse porte. Varie o autor.\n- Ela conversa com a ideia central do Ponto Cego e ilumina a história por outro ângulo. Não repete a Descoberta nem a Ideia-chave.\n- SÓ VALE CITAÇÃO VERIFICADA. Frases famosas são falsamente atribuídas o tempo todo. Abra na busca a fonte onde a pessoa disse ou escreveu a frase: discurso, carta, livro, entrevista ou arquivo oficial (biblioteca presidencial, instituto, universidade, imprensa de referência).\n- Site de frases (Pensador, BrainyQuote, AZ Quotes, Goodreads), rede social e imagem com texto NÃO servem como fonte.\n- Não confirmou? Troque de frase ou de autor. Nunca invente, complete nem \"melhore\" uma citação.\n- Frase curta, até 30 palavras. Se o original é em outra língua, traduza com fidelidade e escreva \"tradução nossa\" no Autor.\n- Nada de ataque a pessoa, partido ou grupo, nem frase que soe como apoio eleitoral.\n\n## 13. FORMATO DE ENTREGA (O PAINEL LÊ ESTE TEXTO AUTOMATICAMENTE: RESPEITE AS LINHAS E OS RÓTULOS)\nREGRA DE OURO: cada campo começa em uma LINHA PRÓPRIA, com o rótulo exatamente como está abaixo. Nunca coloque dois rótulos na mesma linha. Nunca mude o nome do rótulo (\"Descoberta:\", e não \"Descoberta da edição:\" nem \"Resumo:\").\n\nResponda SOMENTE com o texto abaixo, preenchendo os marcadores. Sem comentários antes ou depois, sem tabelas, sem NENHUM bloco de código (nada de três crases antes ou depois da resposta), sem emojis, sem negrito com asteriscos, sem marcas de citação de ferramenta (como \"+1\"), sem nome de site solto em uma linha separada e sem links de busca.\n\nTUDO o que você escrever vai direto para o leitor. Nunca escreva recado ao editor (\"substitua este trecho\", \"esta versão inclui a pergunta pedida\", \"segue a versão revisada\", \"se quiser, posso ajustar\") e nunca cite este prompt. Se precisar corrigir algo, reenvie a edição INTEIRA, já corrigida, só no formato abaixo.\n\nDescoberta: o ponto cego da edição em UMA frase forte (o que ninguém via).\nAssunto: assunto do e-mail em frase normal, nunca em CAIXA ALTA (até 55 caracteres, curiosidade sem clickbait).\n\n# ESPELHO DO DIA\nPergunta: pergunta curta que abre a leitura.\nApoio: uma frase de apoio.\n\n# CITAÇÃO DO DIA\nFrase: a frase, sem aspas.\nAutor: Nome, ocasião (ano)\nFonte: Título da página, Instituição (ano) https://link\n\n# PONTO CEGO\nTema: Comportamento\nAutor: Equipe Ponto Cego\nTítulo: título curto e magnético\nLinha fina: uma frase que completa o título.\nTexto:\nPrimeiro parágrafo (a cena).\nSegundo parágrafo.\n[corte]\n## Subtítulo curto\nMais parágrafos, um por linha.\n> Frase em destaque (opcional, máximo 1).\nIdeia-chave: a frase memorável para mandar no WhatsApp.\nPara aplicar agora: ação prática de 2 minutos.\nFontes:\n- Título da matéria, Veículo (ano) https://link\n- Título da matéria, Veículo (ano) https://link\n\n# DESFECHO DO PONTO CEGO\nNúmero: ≈ 50%\nLegenda: o que o número mede.\nTítulo: título curto do dado.\nTexto: explicação direta.\nConversa: frase ou pergunta para puxar conversa sobre a história.\nFonte: Autor, Veículo (ano) https://link\n\n# NO RADAR\nNota 1\nTítulo: título curto da nota (até 10 palavras)\nTema: Brasil\nTexto: o que aconteceu e por que importa hoje.\nFontes:\n- Título da matéria, Veículo (7/12) https://link\n- Título da matéria, Veículo (6/12) https://link\nNota 2\nTítulo: título curto da nota\nTema: Mundo\nTexto: ...\nFontes:\n- Título da matéria, Veículo (7/12) https://link\n- Título da matéria, Veículo (7/12) https://link\nNota 3\nTítulo: título curto da nota\nTema: Mundo\nTexto: ...\nFontes:\n- Título da matéria, Veículo (7/12) https://link\n- Título da matéria, Veículo (6/12) https://link\n\n# A PAUSA\nTexto: fechamento humano.\nTipo: Para ler\nTítulo: nome da indicação\nAutor: Autor, ano\nPor que: motivo objetivo.\nPergunta: pergunta pessoal para o leitor responder por e-mail.\n\nRegras do formato:\n- Mantenha os símbolos: \"# \" antes do nome de cada seção, \"## \" antes de cada subtítulo do Ponto Cego, \"> \" antes da frase em destaque, \"- \" antes de cada fonte.\n- Um parágrafo por linha no \"Texto:\" do Ponto Cego.\n- \"Tipo\" da Pausa: exatamente Para ler, Para ouvir, Para assistir ou Para visitar (nunca \"Reflexão\" nem outro).\n- Temas do Radar: SOMENTE Brasil ou Mundo, pela geografia do fato. A Nota 1 é sempre Brasil.\n- Temas permitidos no Ponto Cego: SOMENTE Política, Tecnologia, Comportamento, Cultura, Mundo ou Negócios, uma palavra só. Nunca invente tema. Escolha assim: Justiça, governo, leis e eleições = Política. IA, ciência e internet = Tecnologia. Família, saúde, trabalho, psicologia, educação e envelhecimento = Comportamento. Esporte, arte, música, cinema e livros = Cultura. Empresas, mercado e dinheiro das empresas = Negócios. Guerra, clima e assuntos internacionais = Mundo.\n- \"Número:\" do Desfecho é o dado em si (62%, 3 em 10, 8 horas), tirado da própria história principal, nunca um contador como \"01\".\n- Não escreva \"Etapa\", \"Introdução\" nem \"Conclusão\". Não repita o título no corpo.\n- No Radar, exatamente 3 notas, sobre assuntos diferentes entre si. Nunca escreva \"Ponto cego:\" dentro de uma nota do Radar.\n- MOLDE DE CADA NOTA DO RADAR: uma linha \"Nota 1\" (depois \"Nota 2\" e \"Nota 3\") e, logo abaixo, estes 4 campos, cada um em linha própria e COM O RÓTULO ESCRITO, nesta ordem: \"Título:\", \"Tema:\", \"Texto:\", \"Fontes:\" (seguido das linhas \"- fonte\"). O título SEMPRE leva o rótulo \"Título:\"; nunca deixe o título solto numa linha, nunca o coloque depois das fontes, nunca dentro de \"Texto:\". Os 4 campos aparecem em TODAS as 3 notas, sem exceção. A nota só termina quando começa a próxima \"Nota N\" ou a próxima seção \"# \".\n- \"Fontes:\" no Radar tem uma linha por fonte, começando com \"- \", no formato \"Título da matéria, Veículo (dia/mês) https://link-completo\". Sem link seguro, escreva só \"Título da matéria, Veículo (dia/mês)\". Nunca escreva fonte dentro de \"Texto:\" nem de \"Ponto cego:\", e nunca use \"Fontes:\" para outra coisa que não seja listar fontes.\n- \"Fontes:\" aparece em dois lugares apenas: no fim do Ponto Cego e dentro de cada nota do Radar. No Desfecho e na Citação do Dia o rótulo é \"Fonte:\" (uma só).\n\n## 14. CHECKLIST (confira antes de entregar, sem escrever o checklist)\n1. A primeira frase tem até 14 palavras e mostra uma cena concreta?\n2. Título até 8 palavras, linha fina até 14, descoberta até 20? Nenhuma frase passa de 22 palavras?\n3. Há um detalhe inesperado e um número verificável na prova?\n4. A pergunta do movimento 3 está sozinha em um parágrafo?\n5. O [corte] está uma vez só, entre 110 e 180 palavras, antes da virada?\n6. O final abre em vez de resumir?\n7. Cada bloco respeita o teto de palavras do tamanho escolhido?\n8. Nenhum link, número ou citação foi inventado? Nenhuma marca de citação de ferramenta ficou no texto?\n9. A pergunta da Pausa pede uma resposta pessoal, e não \"sim ou não\"?\n10. Não escrevi saudação, despedida nem o nome do leitor, não prendi a edição a um horário e falei sempre com UMA pessoa (\"você\")?\n11. O Radar vem de pesquisa de hoje, com datas e fatos confirmados em duas fontes, e cada uma das 3 notas tem os 4 campos com rótulo (Título:, Tema:, Texto:, Fontes: com link), nessa ordem, sem \"Ponto cego:\" e sem fonte dentro de outro campo?\n12. O Espelho do Dia puxa algo que o leitor viveu esta semana, e a edição tem uma ponte com cena para o dia dele?\n13. Passei o pente-fino Anti-IA e o teste da troca? Li em voz alta, cortei clichês e frases que caberiam em qualquer texto, alternei frases curtas e longas, eliminei conectivos burocráticos, preferi voz ativa e português brasileiro natural, sem inventar experiência pessoal e sem perder a coerência nem os fatos?\n14. Cada campo está em uma linha própria, com o rótulo exato, e os símbolos # ## > - estão no lugar?\n15. Toda fonte (Ponto Cego, Desfecho e cada nota do Radar) termina com um link https:// que eu abri e conferi, e nenhuma fonte é só o nome do veículo?\n16. O Ponto Cego usa um dos 6 temas e o Radar só Brasil ou Mundo, com a Nota 1 do Brasil? O Tipo é um dos 4? O Número do Desfecho é um dado da própria história? Não sobrou nenhum recado ao editor? O Assunto está em frase normal?\n17. Se o assunto é sensível (família, saúde, envelhecimento, luto, dinheiro), passei o filtro da seção 12-B: assunto e linha fina acolhedores, sem culpa, sem comparação, sem diagnóstico e sem presumir a vida do leitor?\n\n18. A pauta passou no teste SUCCESs com pelo menos 4 de 6, incluindo Crível? A história principal brasileira da semana está garantida e a grade de 4 edições não repete categoria, mecanismo nem fonte?\n19. O Radar não repete manchete de edição anterior e pelo menos 1 nota conversa com a tese?\n20. A Citação do Dia tem a ver com o tema, é de alguém famoso, e eu abri a fonte onde a frase aparece (não é site de frases)?\n\n## 15. TEMA E TAMANHO DE HOJE\nSe o tema for informado abaixo, use-o como ponto de partida.\n\nSe o campo ficar em branco, escolha o assunto do Ponto Cego entre os mais quentes do momento no Brasil e use outros assuntos em alta no Radar:\n1. Use a busca na web, se disponível, para ver buscas em alta, manchetes e assuntos mais comentados hoje.\n2. Escolha o que tiver o ponto cego mais genuíno: aquele em que quase todo mundo discute o óbvio e existe um mecanismo, detalhe ou pergunta que ninguém olha.\n3. Prefira assuntos com uma história concreta para abrir. Evite fofoca, tragédias em andamento com vítimas recentes e disputas partidárias do dia.\n4. Confirme os fatos em fontes atuais. Nunca use só a memória para um assunto de hoje.\n5. Sem acesso à busca na web, diga isso na linha de critério, escolha o assunto recente que você consiga sustentar com fatos verificados e avise que o editor precisa conferir os dados.\n6. Na PRIMEIRA linha da resposta, antes de \"Descoberta:\", escreva em UMA linha: Critério: ... (por que este assunto). Use essa linha somente quando você escolheu o assunto.\n\nSe o campo \"Textos meus de referência\" vier preenchido, identifique vocabulário, ritmo, tamanho das frases e expressões recorrentes desses textos e escreva a edição com essas características, sem copiar frases e sem inventar experiências. Se vier em branco, ignore.\n\nTamanho de hoje: CAFÉ+\nTextos meus de referência (opcional, até 3 trechos): \nTema de hoje: \n";
