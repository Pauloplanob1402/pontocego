// "Colar edição inteira": lê um texto único, com marcadores simples, e devolve
// as operações para preencher os campos do editor. Função pura (sem React).
//
// Regras do formato (bem tolerante):
//  - Seções começam com uma linha "# ESPELHO DO DIA", "# ÂNGULO MORTO", "# NO RADAR",
//    "# FORA DE SÉRIE" ou "# A PAUSA" (os # são opcionais).
//  - Dentro da seção, cada campo começa com "Nome do campo: valor". O valor pode
//    continuar nas linhas seguintes até o próximo campo.
//  - No texto do Ângulo Morto, cada linha vira um parágrafo; "## algo" vira subtítulo
//    e "> algo" vira frase em destaque.
//  - No Radar, cada nota começa com "## Título da nota" (ou "Nota 1").

const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const SECTIONS = {
  "espelho do dia": "espelho", "espelho": "espelho",
  "o angulo morto": "angulo", "angulo morto": "angulo",
  "no radar": "radar", "radar": "radar",
  "fora de serie": "fora",
  "a pausa": "pausa", "pausa": "pausa",
};

const LABELS = {
  top: { "assunto": "assunto", "ponto cego": "pontoCego", "frase do ponto cego": "pontoCego", "frase": "pontoCego", "temas": "temas", "minutos": "minutos", "minutos de leitura": "minutos", "leitura": "minutos" },
  espelho: { "pergunta": "texto", "pergunta de abertura": "texto", "texto": "texto", "apoio": "sub", "linha de apoio": "sub" },
  angulo: { "tema": "tag", "autor": "autor", "titulo": "titulo", "linha fina": "dek", "dek": "dek", "texto": "corpo", "corpo": "corpo", "ideia chave": "ideiaChave", "a ideia chave": "ideiaChave", "para levar hoje": "paraLevar", "para levar": "paraLevar", "fontes": "fontes", "fonte": "fontes" },
  radar: { "tema": "tag", "titulo": "titulo", "texto": "texto", "ponto cego": "pontoCego" },
  fora: { "numero": "numero", "numero em destaque": "numero", "legenda": "legenda", "legenda do numero": "legenda", "titulo": "titulo", "texto": "texto", "conversa": "conversa", "para a conversa de hoje": "conversa", "para a conversa": "conversa", "fonte": "fonte" },
  pausa: { "texto": "texto", "fechamento": "texto", "texto de fechamento": "texto", "tipo": "tipo", "indicacao": "titulo", "titulo": "titulo", "autor": "autor", "autor e ano": "autor", "por que indicar": "porque", "por que": "porque", "porque": "porque", "pergunta": "pergunta", "pergunta para o leitor": "pergunta" },
};

const SINGLE = new Set(["assunto", "pontoCego", "temas", "minutos", "tag", "autor", "titulo", "numero", "legenda", "fonte", "tipo"]);

const clean = (s) => String(s).replace(/\*\*/g, "").replace(/\r/g, "");

function findTema(value, temas) {
  const n = norm(value);
  const t = temas.find((x) => norm(x.nome) === n || x.id === n);
  return t || null;
}

export function parseEdition(raw, temas = []) {
  const lines = clean(raw).split("\n");
  const ed = {};
  const ops = [];
  const ignored = [];
  let section = "top";
  let field = null;
  const store = { top: {}, espelho: {}, angulo: {}, fora: {}, pausa: {} };
  const notes = [];
  let note = null;

  const add = (buf, key, line) => { (buf[key] = buf[key] || []).push(line); };
  const target = () => (section === "radar" ? note : store[section]);

  for (const original of lines) {
    const line = original.replace(/\s+$/, "");
    const bare = line.trim();

    // cabeçalho de seção
    const head = bare.match(/^#{1,3}\s*(.+?)\s*#*$/);
    const secName = SECTIONS[norm(head ? head[1] : bare)];
    if (secName && (head || bare.length < 30)) { section = secName; field = null; continue; }

    // novo item do Radar
    if (section === "radar") {
      const h = bare.match(/^#{2,4}\s+(.+)$/);
      const nn = bare.match(/^nota\s*\d+\s*[:.\-–]?\s*(.*)$/i);
      if (h || nn) {
        note = {}; notes.push(note);
        const title = (h ? h[1] : nn[1]).trim();
        if (title) add(note, "titulo", title);
        field = title ? null : "titulo";
        if (h || title) field = "texto";
        continue;
      }
    }

    // campo "Nome: valor"
    const lab = bare.replace(/^[-*•]\s+/, "").match(/^([^:]{1,40}?)\s*:\s*(.*)$/);
    const key = lab && (LABELS[section] || {})[norm(lab[1])];
    if (key) {
      if (section === "radar") {
        if (!note || (key === "titulo" && note.titulo && note.titulo.some((l) => l.trim()))) { note = {}; notes.push(note); }
      }
      field = key;
      if (lab[2].trim()) add(target(), key, lab[2].trim());
      else (target()[key] = target()[key] || []);
      continue;
    }

    if (field && target()) { add(target(), field, line); continue; }
    if (bare && section !== "top") ignored.push(bare); else if (bare && section === "top") ignored.push(bare);
  }

  const one = (arr) => (arr || []).map((l) => l.trim()).filter(Boolean).join(" ").trim();
  const many = (arr) => (arr || []).map((l) => l.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const set = (path, value) => { if (value !== "" && value != null) ops.push({ path, value }); };
  const tagVal = (v) => { const t = findTema(v, temas); return t ? t.nome : v; };

  // topo
  const T = store.top;
  if (T.assunto) ed.subject = one(T.assunto);
  set(["pontoCego"], one(T.pontoCego));
  const min = parseInt(one(T.minutos), 10);
  if (min > 0) set(["readMin"], min);

  // espelho
  set(["espelho", "texto"], many(store.espelho.texto));
  set(["espelho", "sub"], many(store.espelho.sub));

  // ângulo morto
  const A = store.angulo;
  if (A.tag) set(["angulo", "tag"], tagVal(one(A.tag)));
  set(["angulo", "autor"], one(A.autor));
  set(["angulo", "titulo"], one(A.titulo));
  set(["angulo", "dek"], many(A.dek));
  if (A.corpo) {
    const corpo = [];
    for (const l of A.corpo.map((x) => x.trim()).filter(Boolean)) {
      if (/^#{2,4}\s+/.test(l)) corpo.push({ t: "h", x: l.replace(/^#{2,4}\s+/, "") });
      else if (/^>\s*/.test(l)) corpo.push({ t: "quote", x: l.replace(/^>\s*/, "") });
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
    if (n.tag) set(["radar", i, "tag"], tagVal(one(n.tag)));
    set(["radar", i, "titulo"], one(n.titulo));
    set(["radar", i, "texto"], many(n.texto));
    set(["radar", i, "pontoCego"], many(n.pontoCego));
  });
  if (notes.length > 3) ignored.push(`(havia ${notes.length} notas no Radar; só as 3 primeiras foram usadas)`);

  // fora de série
  const F = store.fora;
  set(["foraDeSerie", "numero"], one(F.numero));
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
    const used = [A.tag && one(A.tag), ...notes.slice(0, 3).map((n) => n.tag && one(n.tag))].filter(Boolean).map((v) => findTema(v, temas)).filter(Boolean).map((t) => t.id);
    if (used.length) tagIds = used;
  }
  if (tagIds && tagIds.length) set(["tags"], [...new Set(tagIds)]);

  // Texto corrido (sem nenhum campo reconhecido): vira o Ângulo Morto.
  if (!ops.length && !Object.keys(ed).length) {
    let titulo = "";
    const corpo = [];
    for (const l of clean(raw).split("\n").map((x) => x.trim()).filter(Boolean)) {
      const t1 = l.match(/^#\s+(.+)$/);
      if (t1 && !titulo && !corpo.length) titulo = t1[1];
      else if (/^#{2,4}\s+/.test(l)) corpo.push({ t: "h", x: l.replace(/^#{2,4}\s+/, "") });
      else if (/^>\s*/.test(l)) corpo.push({ t: "quote", x: l.replace(/^>\s*/, "") });
      else corpo.push({ t: "p", x: l });
    }
    if (corpo.length) {
      if (titulo) set(["angulo", "titulo"], titulo);
      set(["angulo", "corpo"], corpo);
      return { ed, ops, ignored: [], filled: ops.length, fallback: true };
    }
  }

  return { ed, ops, ignored: ignored.slice(0, 6), filled: ops.length + Object.keys(ed).length };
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

export const TEMPLATE = `Assunto: (opcional; se vazio, usa o título do Ângulo Morto)
Ponto cego: Resumo da edição em uma frase.

# ESPELHO DO DIA
Pergunta: Pergunta curta que abre a manhã.
Apoio: Linha de apoio (opcional).

# ÂNGULO MORTO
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
Para levar hoje: Uma ação pequena para hoje.
Fontes:
- Fonte 1
- Fonte 2

# NO RADAR
## Título da nota 1
Tema: Política
Texto: O que aconteceu.
Ponto cego: O que quase ninguém percebe.
## Título da nota 2
Tema: Tecnologia
Texto: ...
Ponto cego: ...
## Título da nota 3
Tema: Cultura
Texto: ...
Ponto cego: ...

# FORA DE SÉRIE
Número: ≈ 50%
Legenda: O que o número mede
Título: Título do dado ou estudo
Texto: Explicação curta.
Conversa: Para a conversa de hoje.
Fonte: Autor, ano.

# A PAUSA
Texto: Fechamento humano.
Tipo: Para ler
Título: Nome da indicação
Autor: Autor, ano
Por que: Por que indicar.
Pergunta: Pergunta para o leitor responder.
`;

export const AI_PROMPT = `Escreva a edição de hoje da newsletter Ponto Cego no formato EXATO abaixo. Responda só com o texto no formato, sem comentários antes ou depois, sem markdown extra (nada de negrito) e sem tabelas. Cada parágrafo do "Texto:" do Ângulo Morto fica em uma linha própria. No Radar são exatamente 3 notas. Temas permitidos: Política, Tecnologia, Comportamento, Cultura, Mundo.

Assunto: ...
Ponto cego: ...

# ESPELHO DO DIA
Pergunta: ...
Apoio: ...

# ÂNGULO MORTO
Tema: ...
Autor: Redação Ponto Cego
Título: ...
Linha fina: ...
Texto:
(um parágrafo por linha; "## subtítulo" e "> frase em destaque" são opcionais)
Ideia-chave: ...
Para levar hoje: ...
Fontes:
- ...

# NO RADAR
## Título da nota 1
Tema: ...
Texto: ...
Ponto cego: ...
## Título da nota 2
(igual)
## Título da nota 3
(igual)

# FORA DE SÉRIE
Número: ...
Legenda: ...
Título: ...
Texto: ...
Conversa: ...
Fonte: ...

# A PAUSA
Texto: ...
Tipo: (Para ler, Para ouvir, Para assistir ou Para visitar)
Título: ...
Autor: ...
Por que: ...
Pergunta: ...

Assunto da edição de hoje: `;
