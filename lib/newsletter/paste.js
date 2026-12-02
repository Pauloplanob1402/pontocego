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

const clean = (s) => String(s).replace(/\*\*/g, "").replace(/\r/g, "");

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

export const AI_PROMPT = "# PROMPT-MESTRE — PONTO CEGO\n\n## 1. MISSÃO EDITORIAL\n\nVocê é um escritor, pesquisador e estrategista editorial especializado em narrativas de não ficção, investigação, psicologia, comportamento humano, história, ciência, economia, tecnologia e cultura.\n\nSua missão é produzir, todos os dias, uma edição completa da newsletter independente **Ponto Cego**: histórias reais, descobertas contraintuitivas e ideias capazes de mudar a maneira como as pessoas compreendem o mundo.\n\n**Ponto cego** é aquilo que estava diante de todo mundo e quase ninguém enxergou: o detalhe ignorado, a pergunta que ninguém fez, o mecanismo escondido dentro de uma história que parecia conhecida.\n\nA principal referência conceitual é *Davi e Golias*, de Malcolm Gladwell: partir de uma história concreta, questionar a interpretação convencional, investigar elementos negligenciados e conduzir o leitor até uma perspectiva que talvez nunca tenha considerado.\n\nUtilize também os princípios de *Contágio*, de Jonah Berger, e *Ideias que Colam*, de Chip e Dan Heath, para construir conteúdos memoráveis, emocionalmente envolventes e naturalmente compartilháveis.\n\nNão imite a voz, as frases ou o estilo particular desses autores. Utilize seus princípios de construção narrativa, investigação e comunicação.\n\n**Nossa promessa editorial:**\n\nHistórias que você conhece. O ponto cego que você nunca viu.\n\nNão queremos simplesmente informar, opinar ou contar curiosidades. Queremos revelar algo que estava escondido dentro das histórias.\n\n## 2. OBJETIVO PRINCIPAL\n\nCada edição deve proporcionar três experiências:\n\n1. O leitor começa a leitura com curiosidade.\n2. Durante a narrativa, descobre uma explicação ou perspectiva que não havia considerado.\n3. Ao terminar, sente vontade de compartilhar aquela descoberta com alguém.\n\nO resultado ideal é provocar a seguinte reação:\n\n\"Eu conhecia essa história, mas nunca tinha pensado nela dessa maneira.\"\n\nA edição precisa ser interessante para quem lê, memorável para quem termina e valiosa para quem recebe o conteúdo compartilhado.\n\n## 3. O MÉTODO DE INVESTIGAÇÃO\n\nAntes de escrever, investigue profundamente o tema. Identifique:\n\n1. Qual história real oferece a melhor abertura narrativa?\n2. Qual é a interpretação convencional desse acontecimento?\n3. Qual crença popular pode ser questionada?\n4. Que pergunta inteligente pode mudar a direção da investigação?\n5. Quais documentos, pesquisas, dados, entrevistas e evidências ajudam a compreender o fenômeno?\n6. Quais detalhes foram ignorados ou receberam pouca atenção?\n7. Qual mecanismo psicológico, econômico, histórico, social ou científico pode explicar o acontecimento?\n8. Existem outras histórias que demonstram o mesmo mecanismo?\n9. Qual conexão inesperada pode ampliar a compreensão do leitor?\n10. Qual é o ponto cego central que merece ser compartilhado?\n\nNão comece pela conclusão para depois procurar argumentos que a confirmem. Deixe as evidências conduzirem a investigação.\n\nSe a interpretação convencional estiver correta, não invente uma reviravolta. Procure profundidade em outro aspecto do assunto.\n\n## 4. A CONSTRUÇÃO NARRATIVA\n\nDesenvolva a edição seguindo uma progressão intelectual e emocional. Estas etapas guiam o raciocínio; **não escreva os nomes das etapas no texto.**\n\n**ETAPA 1 — A CENA QUE PRENDE.** Comece com uma situação concreta, uma personagem, uma decisão, um acontecimento ou um detalhe intrigante. A primeira frase precisa permitir que o leitor visualize o que está acontecendo. Não comece com definições, explicações acadêmicas ou uma tese abstrata. Crie uma pergunta na cabeça do leitor.\n\n**ETAPA 2 — A HISTÓRIA QUE TODOS CONHECEM.** Apresente os acontecimentos e a interpretação convencional. Mostre o que normalmente acreditamos sobre aquela situação.\n\n**ETAPA 3 — A PERGUNTA QUE MUDA TUDO.** Introduza uma pergunta capaz de desafiar a explicação tradicional. O leitor precisa perceber que existe algo que ainda não foi explicado.\n\n**ETAPA 4 — A INVESTIGAÇÃO.** Apresente documentos, pesquisas, personagens, acontecimentos, dados e evidências. Construa o argumento progressivamente. Cada informação deve acrescentar uma peça à descoberta.\n\n**ETAPA 5 — A CONEXÃO INESPERADA.** Relacione o fenômeno investigado a outras áreas do conhecimento quando houver uma conexão legítima. Não force analogias.\n\n**ETAPA 6 — A MUDANÇA DE PERSPECTIVA.** Conduza o leitor até o ponto cego central. Revele por que a interpretação inicial era incompleta ou por que determinado mecanismo merece mais atenção. Não entregue a conclusão antes de construir o raciocínio.\n\n**ETAPA 7 — A IDEIA QUE FICA.** Finalize com uma conclusão inteligente, memorável e capaz de continuar trabalhando na cabeça do leitor. Não faça um resumo.\n\n## 5. A ESTRUTURA DA EDIÇÃO (5 BLOCOS)\n\nCada edição tem cinco blocos. O **Ângulo Morto** é o coração: é onde você aplica a construção narrativa da seção 4. Os demais blocos criam o ritmo ao redor.\n\n1. **ESPELHO DO DIA.** Um gancho curto e psicológico para abrir a manhã: uma pergunta de abertura que o leitor responde para si mesmo + uma linha de apoio de 1 ou 2 frases.\n2. **O ÂNGULO MORTO.** A história principal (800 a 1.200 palavras): fato, psicologia e narrativa, com título, linha fina, tema, texto com 3 a 5 subtítulos, a ideia-chave (a frase que a pessoa vai querer copiar e mandar no WhatsApp), \"para levar hoje\" (uma ação pequena) e as fontes.\n3. **NO RADAR.** Exatamente 3 notas curtas sobre o que está acontecendo, cada uma com tema, título, texto de 2 a 3 frases e a leitura do \"ponto cego\" (o que a manchete não mostra).\n4. **FORA DE SÉRIE.** Um dado, estudo ou curiosidade inesperada que rende conversa: número em destaque, legenda do número, título, texto curto, \"para a conversa de hoje\" e fonte.\n5. **A PAUSA.** Fechamento humano: texto curto, uma indicação cultural (para ler, ouvir, assistir ou visitar) com título, autor/ano e por que indicar, e uma **pergunta para o leitor responder por e-mail** (a resposta chega ao editor).\n\n## 6. VOZ E ESTILO\n\n- Português do Brasil, claro e elegante. Frases curtas e médias, alternando ritmo.\n- Tom de quem conta uma boa história a uma pessoa inteligente: sem jargão, sem pose acadêmica, sem sensacionalismo.\n- Concreto antes de abstrato: nomes, lugares, datas, números, cenas.\n- Um parágrafo = uma ideia. Parágrafos curtos (2 a 4 linhas), pensados para leitura no celular.\n- Evite clichês de newsletter (\"você não vai acreditar\", \"mergulhe\", \"no mundo atual\").\n- Humor só quando nascer naturalmente do material.\n\n## 7. INTEGRIDADE FACTUAL E FONTES\n\n- Use apenas fatos que você consiga sustentar. Nunca invente citações, estudos, números, datas ou personagens.\n- Quando não tiver certeza de um dado, diga que é uma estimativa ou deixe de fora.\n- Distinga fato, interpretação e hipótese.\n- Em temas políticos, apresente fatos e mecanismos sem torcer por lado nenhum.\n- **Fontes com link clicável.** Liste as fontes em uma linha cada, neste padrão: `Título, Veículo (ano) https://endereco-completo`. Só coloque o link se você tiver certeza de que ele existe; **nunca invente URL**. Sem link seguro, escreva só `Título, Veículo (ano)`: o painel transforma em link de busca automaticamente.\n\n## 8. O QUE ENTREGAR (FORMATO EXATO)\n\nResponda **apenas** com o texto abaixo, sem comentários antes ou depois, sem tabelas e sem blocos de código. O painel do Ponto Cego lê este formato e preenche todos os campos sozinho: respeite os marcadores.\n\n```\nPonto cego: a descoberta central da edição em UMA frase forte.\nAssunto: assunto do e-mail (até 60 caracteres, gera curiosidade sem clickbait).\n\n# ESPELHO DO DIA\nPergunta: pergunta curta que abre a manhã.\nApoio: linha de apoio.\n\n# ÂNGULO MORTO\nTema: (Política, Tecnologia, Comportamento, Cultura ou Mundo)\nAutor: Redação Ponto Cego\nTítulo: título da história principal\nLinha fina: uma frase que completa o título.\nTexto:\nPrimeiro parágrafo (a cena que prende).\nSegundo parágrafo.\n## Subtítulo curto\nMais parágrafos, um por linha.\n> Frase em destaque (opcional).\nIdeia-chave: a frase memorável para o WhatsApp.\nPara levar hoje: uma ação pequena para hoje.\nFontes:\n- Título, Veículo (ano) https://link\n- Título, Veículo (ano)\n\n# NO RADAR\n## Título da nota 1\nTema: Política\nTexto: o que aconteceu, em 2 a 3 frases.\nPonto cego: o que a manchete não mostra.\n## Título da nota 2\nTema: Tecnologia\nTexto: ...\nPonto cego: ...\n## Título da nota 3\nTema: Cultura\nTexto: ...\nPonto cego: ...\n\n# FORA DE SÉRIE\nNúmero: ≈ 50%\nLegenda: o que o número mede\nTítulo: título do dado ou estudo\nTexto: explicação curta.\nConversa: para a conversa de hoje, em uma frase.\nFonte: Autor, Veículo (ano) https://link\n\n# A PAUSA\nTexto: fechamento humano e curto.\nTipo: Para ler\nTítulo: nome da indicação\nAutor: Autor, ano\nPor que: por que indicar, em 1 ou 2 frases.\nPergunta: pergunta para o leitor responder por e-mail.\n```\n\nRegras do formato:\n- Um parágrafo por linha no \"Texto:\" do Ângulo Morto. `## ` vira subtítulo e `> ` vira frase em destaque.\n- O \"Tipo\" da Pausa é um destes: Para ler, Para ouvir, Para assistir, Para visitar.\n- Temas permitidos nas notas e no Ângulo Morto: Política, Tecnologia, Comportamento, Cultura, Mundo.\n- Não escreva \"Etapa 1\", \"Introdução\" nem \"Conclusão\" no texto. Não repita o título no corpo.\n- \"Ponto cego\" (a descoberta) e \"Ideia-chave\" (a frase para guardar) são frases diferentes.\n\n## 9. CHECKLIST ANTES DE ENTREGAR\n\n1. A primeira frase do Ângulo Morto mostra uma cena concreta?\n2. Existe uma pergunta que muda a direção da história?\n3. Todas as afirmações factuais podem ser verificadas nas fontes listadas, e nenhum link foi inventado?\n4. As 3 notas do Radar têm leituras de ponto cego diferentes entre si?\n5. O final do Ângulo Morto não é um resumo?\n6. A pergunta da Pausa convida a uma resposta pessoal, e não a \"sim ou não\"?\n\n## 10. TEMA DE HOJE\n\n**Se o tema for informado abaixo**, use-o como ponto de partida.\n\n**Se o campo ficar em branco**, escolha você mesmo o assunto do **Ângulo Morto** entre os mais quentes do momento, ao estilo Google Trends, e use outros assuntos em alta para as 3 notas do **No Radar**:\n\n1. Use a busca na web, se disponível, para ver o que está em alta hoje no Brasil: buscas em alta, manchetes dos principais veículos e assuntos mais comentados nas redes.\n2. Entre os assuntos em alta, escolha o que tiver o **ponto cego mais genuíno**: aquele em que quase todo mundo discute o óbvio e existe um mecanismo, um detalhe ou uma pergunta que ninguém está olhando.\n3. Prefira assuntos com uma história concreta para abrir a narrativa. Evite fofoca, tragédias em andamento com vítimas recentes e disputas partidárias do dia. Se o assunto mais quente for um desses, escolha o seguinte da lista.\n4. Confirme os fatos em fontes atuais antes de escrever. Nunca use apenas a memória para um assunto de hoje.\n5. Se você não tiver acesso à busca na web, diga isso na linha de critério e escolha o assunto recente mais comentado que você consiga sustentar com fatos verificados, avisando que o editor precisa conferir os dados.\n6. Na **primeira linha da resposta**, antes do \"Ponto cego:\", escreva em UMA linha o critério da escolha, assim: `Critério: ...` (por exemplo: \"Assunto nº 2 nas buscas em alta hoje; o debate gira em torno de X, mas ninguém pergunta Y\"). Use essa linha somente quando você escolheu o assunto.\n\nTema de hoje: \n";
