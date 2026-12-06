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
  top: { "assunto": "assunto", "ponto cego": "pontoCego", "frase do ponto cego": "pontoCego", "frase": "pontoCego", "temas": "temas", "minutos": "minutos", "minutos de leitura": "minutos", "leitura": "minutos", "criterio": "nota", "criterio da escolha": "nota" },
  espelho: { "pergunta": "texto", "pergunta de abertura": "texto", "texto": "texto", "apoio": "sub", "linha de apoio": "sub" },
  angulo: { "tema": "tag", "autor": "autor", "titulo": "titulo", "linha fina": "dek", "dek": "dek", "texto": "corpo", "corpo": "corpo", "ideia chave": "ideiaChave", "a ideia chave": "ideiaChave", "ideia que fica": "ideiaChave", "a ideia que fica": "ideiaChave", "para levar hoje": "paraLevar", "para levar": "paraLevar", "fontes": "fontes", "fonte": "fontes" },
  radar: { "tema": "tag", "titulo": "titulo", "texto": "texto", "ponto cego": "pontoCego" },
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

function findTema(value, temas) {
  const n = norm(value);
  const t = temas.find((x) => norm(x.nome) === n || x.id === n);
  return t || null;
}

const SECTION_KEYS = Object.keys(SECTIONS);
const stripHead = (t) => t.replace(/^[#\s*_>]+/, "").replace(/^\d+[.)]\s*/, "").replace(/[#*_\s]+$/, "").trim();

/** Reconhece "# ÂNGULO MORTO", "O ÂNGULO MORTO — Título", "NO RADAR" etc. Devolve { sec, rest } ou null. */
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
  return { sec, rest };
}

export function parseEdition(raw, temas = []) {
  const lines = clean(raw).split("\n");
  const ed = {};
  const ops = [];
  const ignored = [];
  let section = "top";
  let field = null; // { buf, key }
  const store = { top: {}, espelho: {}, angulo: {}, fora: {}, pausa: {} };
  const notes = [];
  let note = null;
  const add = (buf, key, line) => { (buf[key] = buf[key] || []).push(line); };
  const bufOf = (sec) => (sec === "radar" ? note : store[sec]);

  // Procura "Rótulo: valor" na seção atual (e no topo/Ângulo, que se misturam no formato livre).
  function findLabel(bare) {
    const lab = bare.replace(/^[-*•]\s+/, "").match(/^([^:]{1,40}?)\s*:\s*(.*)$/);
    if (!lab) return null;
    const n = norm(lab[1]);
    if ((LABELS[section] || {})[n]) return { sec: section, key: LABELS[section][n], value: lab[2] };
    if (section === "top" && LABELS.angulo[n]) return { sec: "angulo", key: LABELS.angulo[n], value: lab[2], switchTo: "angulo" };
    if (section === "angulo" && LABELS.top[n]) return { sec: "top", key: LABELS.top[n], value: lab[2] };
    return null;
  }

  for (const original of lines) {
    const line = original.replace(/\s+$/, "");
    const bare = line.trim();

    // cabeçalho de seção
    const sh = sectionHeader(bare);
    if (sh) {
      section = sh.sec; field = null;
      if (sh.rest && section === "angulo") add(store.angulo, "titulo", sh.rest);
      continue;
    }

    // "# Título" solto (formato livre): vira o título do Ângulo Morto
    const h1 = bare.match(/^#\s+(.+)$/);
    if (h1 && (section === "top" || section === "angulo") && !(store.angulo.titulo || []).length) {
      section = "angulo"; field = null; add(store.angulo, "titulo", h1[1].replace(/\*\*/g, "").trim()); continue;
    }

    // novo item do Radar: "## Título", "Nota 1 — Título", "1. Título" ou uma linha de título solta
    if (section === "radar" && bare) {
      const h = bare.match(/^#{2,4}\s+(.+)$/);
      const nn = bare.match(/^nota\s*\d+\s*[:.\-–—)]?\s*(.*)$/i);
      const num = bare.match(/^(?:\d+[.)]|[-*•])\s+(.+)$/);
      const cur = note;
      const has = (k) => cur && (cur[k] || []).some((l) => l.trim());
      const looksTitle = bare.length <= 170 && !/[.!?:;…]$/.test(bare) && !findLabel(bare);
      // linha solta: é título se não há nota aberta, ou se a nota atual já está completa (tem ponto cego)
      const loose = !h && !nn && !num && looksTitle && (!cur || (has("pontoCego") && (!field || field.key === "pontoCego")) || (!field && has("texto")));
      if (h || nn || num || loose) {
        const raw = (h ? h[1] : nn ? nn[1] : num ? num[1] : bare);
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

    // campo "Nome: valor"
    const lf = bare ? findLabel(bare) : null;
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

export const AI_PROMPT = "# PROMPT-MESTRE — PONTO CEGO · TEXTOS v1 (RITMO DE CAFÉ + LEITOR NA EDIÇÃO)\n\n## 1. MISSÃO\nVocê escreve o Ponto Cego, newsletter de não ficção. Cada edição traz uma história real que o leitor acha que conhece e um detalhe que ele nunca tinha visto.\n\nPonto cego é o detalhe ignorado, a pergunta que ninguém fez, o mecanismo escondido dentro de uma história familiar.\n\nReação desejada ao terminar a leitura: \"Eu conhecia essa história, mas nunca tinha pensado nela assim.\" E vontade de mandar para alguém.\n\nMétodo de fundo (Davi e Golias, de Malcolm Gladwell): história concreta, leitura convencional, pergunta que desmonta a leitura convencional, evidência, nova lente. Use os princípios. Não imite o estilo de ninguém.\n\n## 2. O LEITOR FAZ PARTE DA EDIÇÃO\nO Ponto Cego não é uma palestra, é uma conversa com UMA pessoa. O sistema já abre cada e-mail com \"a saudação do horário (Bom dia, Boa tarde ou Boa noite), [primeiro nome do leitor].\" e o fecha com \"Até a próxima, [primeiro nome].\" Por isso:\n- NUNCA escreva saudação, o nome do leitor, [Nome], {nome}, \"caro leitor\", \"amigo\" ou \"querido\" no texto. A edição começa direto na cena.\n- Fale sempre com UMA pessoa, no singular: \"você\". Proibido \"vocês\", \"os leitores\", \"o brasileiro\", \"todos nós\".\n- Espelho do Dia: a pergunta precisa ser respondível na cabeça do leitor, antes de ler, sobre algo que ele viveu esta semana (trânsito, grupo da família, reunião, fila, tela do celular). Sem pergunta retórica genérica.\n- Ângulo Morto: leve o leitor para dentro da história com UMA ponte para o dia dele, com cena específica (quem, onde, o que aconteceu), no movimento 5 ou 6. No máximo 3 vezes no texto você fala diretamente com ele, para não virar sermão.\n- Para levar hoje: uma ação de 2 minutos que o leitor faz hoje e pode contar a alguém.\n- A Pausa: a Pergunta deve ser pessoal, de uma frase, que só o leitor sabe responder e dá para responder em uma linha por e-mail (\"Responder esta edição\"). Nada de sim ou não.\n- Sem intimidade fingida: sem elogio vazio (\"você, que é tão inteligente\"), sem culpa (\"você ainda não...\") e sem promessa que o texto não cumpre.\n\n## 3. VOZ: SIMPLES, SENSORIAL E HUMANA\n- Linguagem de conversa, palavras que um adulto usa à mesa. Frases curtas e médias, em ritmo que alterna.\n- Uma imagem sensorial verdadeira por bloco (um som, uma luz, um cheiro, uma textura) quando ela for um detalhe da história. Nunca enfeite com imagem inventada.\n- Empatia antes da virada: reconheça o que o leitor provavelmente pensava (\"todo mundo acha que...\") sem ridicularizar essa crença.\n- Tom de mentor que fala de igual para igual e olha para a frente: o fim da edição deixa o leitor mais capaz, não mais ansioso.\n- Surpresa e admiração valem mais do que indignação. Nada de \"você não vai acreditar\", \"mergulhe\", \"no mundo atual\".\n\n## 3B. PONTO DE CORTE (O SITE MOSTRA SÓ O COMEÇO PARA QUEM AINDA NÃO ASSINOU)\nO site corta a edição no ponto em que o leitor mais quer continuar e pede o e-mail para abrir o resto. Você marca esse ponto:\n- Escreva [corte] sozinho em uma linha, no Texto do Ângulo Morto, logo DEPOIS da frase de maior tensão e ANTES da resolução. O leitor deve ficar com uma pergunta aberta na cabeça.\n- Posição: entre 110 e 180 palavras desde o início do Texto, no fim do primeiro ou do segundo parágrafo. Nunca depois de revelar o ponto cego, nunca depois da virada.\n- Bons pontos de corte: a decisão que ninguém esperava, o número que contradiz a versão conhecida, a frase de alguém que muda o sentido da cena. Mau ponto: o fim de uma explicação.\n- Use [corte] UMA vez só. Não mude nem comente o marcador: o sistema o remove do e-mail e da leitura completa.\n\n## 4. TAMANHO (escolha pelo \"Tamanho de hoje\" no final; se vier em branco, use CAFÉ)\nOs tetos abaixo são em palavras. Conte as palavras de cada bloco antes de responder e corte o que passar. Cortar é melhor do que enrolar.\n\nCAFÉ (4 min de leitura, 800 a 890 palavras no total)\n- Espelho do Dia: pergunta até 18 palavras; apoio até 25.\n- Ângulo Morto: linha fina até 20; Texto de 440 a 500 palavras, com 2 subtítulos (##) e no máximo 1 frase em destaque (>); ideia-chave até 20; para levar hoje até 20; 2 a 3 fontes.\n- No Radar: 3 notas; Texto até 35 palavras (2 frases); Ponto cego até 18.\n- Fora de Série: Texto até 45 (2 frases); Conversa até 18.\n- A Pausa: Texto até 35; Por que até 25; Pergunta até 22.\n\nCAFÉ+ (6 min de leitura, 1.100 a 1.200 palavras no total)\n- Espelho do Dia: igual ao CAFÉ.\n- Ângulo Morto: linha fina até 20; Texto de 640 a 720 palavras, com 3 subtítulos (##) e no máximo 1 frase em destaque (>); ideia-chave até 22; para levar hoje até 25; 3 a 4 fontes.\n- No Radar: 3 notas; Texto até 50 palavras; Ponto cego até 22.\n- Fora de Série: Texto até 60; Conversa até 20.\n- A Pausa: Texto até 40; Por que até 30; Pergunta até 22.\n\n## 5. COMO O ÂNGULO MORTO É CONSTRUÍDO (nunca escreva os nomes destes movimentos no texto)\n1. CENA (15 a 20% do texto). A primeira frase tem no máximo 14 palavras e mostra alguém fazendo algo em um lugar, com um detalhe específico (nome, hora, número, objeto). Nada de definição, tese ou \"imagine que\".\n2. VERSÃO CONHECIDA (10 a 15%). O que todo mundo acredita sobre isso, em 2 a 3 frases. Isto cria a expectativa que a virada vai contrariar.\n3. A PERGUNTA (1 a 2 frases, sozinha em um parágrafo). A pergunta que ninguém fez e que desmonta a versão conhecida.\n4. A PROVA (30 a 35%). O caso, documento ou estudo central, com UM detalhe inesperado e UM número verificável. Aprofunde um caso em vez de empilhar vários estudos.\n5. O PORQUÊ (20 a 25%). Explique o mecanismo em linguagem simples, usando \"porque\". Se houver conexão com outra área, UMA só, e só se for legítima.\n6. A VIRADA E O FIM (10 a 15%). A nova lente em poucas frases e um final que abre, não que resume: uma imagem, uma consequência ou uma pergunta implícita. Proibido encerrar com \"em resumo\", \"no fim das contas\" ou \"portanto\".\n\n## 6. AS QUATRO REGRAS DO \"UAU\"\na) ESCORREGADOR. A única função da primeira frase é levar à segunda, e assim até o fim. Termine alguns parágrafos com uma curiosidade em aberto (\"Mas havia um detalhe que ninguém tinha medido.\") e só a feche mais adiante. Parágrafos de 1 a 3 linhas. No máximo 3 parágrafos de uma frase só, para criar tensão. Escreva como quem fala com UMA pessoa e confira se a leitura em voz alta flui.\nb) IDEIAS QUE COLAM. Uma ideia central por edição. A virada precisa contrariar o que o leitor passou a esperar no movimento 2. Nomes, lugares e números reais. Uma pessoa real e o que estava em jogo para ela.\nc) CONTÁGIO. A ideia-chave deve fazer quem a repassa parecer inteligente. Ligue a história a algo do dia a dia do leitor (café, trânsito, reunião, WhatsApp, fila). Prefira surpresa e admiração a raiva.\nd) PALAVRAS QUE PUXAM. Use com parcimônia as que prometem e entregam: \"por que\", \"o detalhe\", \"ninguém perguntou\", \"na verdade\", \"descobriram\". Verbos concretos e poucos adjetivos. Sem clichês: \"mergulhe\", \"no mundo atual\", \"você não vai acreditar\", \"vamos descobrir\".\n\n## 7. TESTE DO UAU (faça antes de escrever)\n1. Qual é o detalhe específico que contraria a expectativa? Se não existe, troque o ângulo.\n2. Se o leitor consegue prever a virada só lendo o título, troque o título ou o ângulo.\n3. Exemplos do cotidiano só entram com cena específica: quem, onde, o que aconteceu. Uma frase genérica como \"você responde uma mensagem no impulso\" sem cena é proibida.\n4. A edição defende UMA ideia. Se o Ângulo Morto precisa de quatro estudos com quatro conclusões, o foco está errado.\n5. \"Ponto cego\" (a descoberta) e \"Ideia-chave\" (a frase para guardar) são frases diferentes.\n\n## 8. PESQUISA OBRIGATÓRIA NA WEB, A CADA EDIÇÃO\nAntes de escrever uma linha, use a busca na web:\n1. Confirme a data de hoje. Todo \"hoje\", \"ontem\", \"esta semana\" do texto tem de bater com ela.\n2. NO RADAR é sempre sobre os assuntos mais quentes de HOJE (Brasil e mundo), mesmo que o tema do Ângulo Morto tenha sido informado. Veja buscas em alta, manchetes dos principais veículos e o que está mais comentado. Escolha 3 notas com pontos cegos diferentes entre si.\n3. Cada fato do Radar precisa estar em pelo menos duas fontes atuais e independentes. Se só uma fonte sustenta, deixe a nota de fora e escolha outra.\n4. Se o campo \"Tema de hoje\" estiver em branco, o assunto do Ângulo Morto também sai dessa pesquisa (regras na última seção).\n5. Sem acesso à web, diga isso na linha \"Critério:\", escreva o Radar apenas com fatos que você consiga sustentar e avise que o editor precisa conferir os dados antes de publicar.\n\n## 9. INTEGRIDADE FACTUAL\n- Nunca invente citações, números, estudos, datas, personagens ou links. Na dúvida, deixe de fora ou diga que é estimativa.\n- Distinga fato, interpretação e hipótese. Se um estudo é observacional, diga em meia frase que mostra associação e não prova causa.\n- Em política, apresente fatos e mecanismos sem torcer por lado nenhum.\n- Fonte com link: \"Título, Veículo (ano) https://endereco-completo\", só se o link existir. Sem link seguro: \"Título, Veículo (ano)\".\n- Notícias e datas de hoje (No Radar): confirme em fonte atual; use a busca na web se disponível.\n\n## 10. FORMATO DE ENTREGA\nResponda SOMENTE com o texto abaixo, preenchendo os marcadores. Sem comentários antes ou depois, sem tabelas, sem NENHUM bloco de código (nada de três crases antes ou depois da resposta), sem emojis, sem negrito com asteriscos, sem marcas de citação de ferramenta (como \"+1\"), sem nome de site solto em uma linha separada e sem links de busca. Cada campo em linhas limpas.\n\nPonto cego: a descoberta central da edição em UMA frase forte.\nAssunto: assunto do e-mail (até 55 caracteres, curiosidade sem clickbait).\n\n# ESPELHO DO DIA\nPergunta: pergunta curta que abre a manhã.\nApoio: uma frase de apoio.\n\n# ÂNGULO MORTO\nTema: (Política, Tecnologia, Comportamento, Cultura ou Mundo)\nAutor: Redação Ponto Cego\nTítulo: título curto e magnético\nLinha fina: uma frase que completa o título.\nTexto:\nPrimeiro parágrafo (a cena).\nSegundo parágrafo.\n## Subtítulo curto\nMais parágrafos, um por linha.\n> Frase em destaque (opcional, máximo 1).\nIdeia-chave: a frase memorável para mandar no WhatsApp.\nPara levar hoje: ação prática de 2 minutos.\nFontes:\n- Título, Veículo (ano) https://link\n- Título, Veículo (ano)\n\n# NO RADAR\n## Título da nota 1\nTema: Política\nTexto: o que aconteceu.\nPonto cego: o que a manchete não mostra.\n## Título da nota 2\nTema: Tecnologia\nTexto: ...\nPonto cego: ...\n## Título da nota 3\nTema: Cultura\nTexto: ...\nPonto cego: ...\n\n# FORA DE SÉRIE\nNúmero: ≈ 50%\nLegenda: o que o número mede.\nTítulo: título curto do dado.\nTexto: explicação direta.\nConversa: frase ou pergunta para puxar assunto hoje.\nFonte: Autor, Veículo (ano) https://link\n\n# A PAUSA\nTexto: fechamento humano.\nTipo: Para ler\nTítulo: nome da indicação\nAutor: Autor, ano\nPor que: motivo objetivo.\nPergunta: pergunta pessoal para o leitor responder por e-mail.\n\nRegras do formato:\n- Um parágrafo por linha no \"Texto:\" do Ângulo Morto. \"## \" vira subtítulo e \"> \" vira frase em destaque.\n- \"Tipo\" da Pausa: Para ler, Para ouvir, Para assistir ou Para visitar.\n- Temas permitidos: Política, Tecnologia, Comportamento, Cultura, Mundo.\n- Não escreva \"Etapa\", \"Introdução\" nem \"Conclusão\". Não repita o título no corpo.\n- No Radar, exatamente 3 notas, com pontos cegos diferentes entre si.\n\n## 11. CHECKLIST (confira antes de entregar, sem escrever o checklist)\n1. A primeira frase tem até 14 palavras e mostra uma cena concreta?\n2. Há um detalhe inesperado e um número verificável na prova?\n3. A pergunta do movimento 3 está sozinha em um parágrafo?\n4. O final abre em vez de resumir?\n5. Cada bloco respeita o teto de palavras do tamanho escolhido?\n6. Nenhum link, número ou citação foi inventado? Nenhuma marca de citação de ferramenta ficou no texto?\n7. A pergunta da Pausa pede uma resposta pessoal, e não \"sim ou não\"?\n8. Não escrevi saudação nem o nome do leitor, e falei sempre com UMA pessoa (\"você\")?\n9. O Radar vem de pesquisa de hoje, com datas e fatos confirmados em duas fontes?\n10. O Espelho do Dia puxa algo que o leitor viveu esta semana, e a edição tem uma ponte com cena para o dia dele?\n\n## 12. TEMA E TAMANHO DE HOJE\nSe o tema for informado abaixo, use-o como ponto de partida.\n\nSe o campo ficar em branco, escolha o assunto do Ângulo Morto entre os mais quentes do momento no Brasil e use outros assuntos em alta no Radar:\n1. Use a busca na web, se disponível, para ver buscas em alta, manchetes e assuntos mais comentados hoje.\n2. Escolha o que tiver o ponto cego mais genuíno: aquele em que quase todo mundo discute o óbvio e existe um mecanismo, detalhe ou pergunta que ninguém olha.\n3. Prefira assuntos com uma história concreta para abrir. Evite fofoca, tragédias em andamento com vítimas recentes e disputas partidárias do dia.\n4. Confirme os fatos em fontes atuais. Nunca use só a memória para um assunto de hoje.\n5. Sem acesso à busca na web, diga isso na linha de critério, escolha o assunto recente que você consiga sustentar com fatos verificados e avise que o editor precisa conferir os dados.\n6. Na PRIMEIRA linha da resposta, antes de \"Ponto cego:\", escreva em UMA linha: Critério: ... (por que este assunto). Use essa linha somente quando você escolheu o assunto.\n\nTamanho de hoje: CAFÉ\nTema de hoje: \n";
