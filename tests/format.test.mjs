// Garante que PROMPT, MODELO (TEMPLATE), PARSER e EDIÇÃO falam a mesma língua.
// Rodar:  npm test
// Next resolve imports sem ".js"; o Node não. Por isso o teste roda numa cópia temporária de lib/ com as extensões acrescentadas.
import { cpSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(join(tmpdir(), "pc-test-"));
cpSync(join(root, "lib"), join(tmp, "lib"), { recursive: true });
writeFileSync(join(tmp, "package.json"), '{"type":"module"}');
(function fix(dir) {
  for (const n of readdirSync(dir)) {
    const f = join(dir, n);
    if (statSync(f).isDirectory()) fix(f);
    else if (f.endsWith(".js")) writeFileSync(f, readFileSync(f, "utf8").replace(/(from\s+")(\.{1,2}\/[^"]+?)(")/g, (m, a, b, c) => (b.endsWith(".js") ? m : a + b + ".js" + c)));
  }
})(join(tmp, "lib"));
const load = (p) => import(pathToFileURL(join(tmp, "lib", p)).href);
const { parseEdition, applyOps, TEMPLATE, AI_PROMPT, mapTemaSinonimo } = await load("newsletter/paste.js");
const { EMPTY_CONTENT, normalizeContent, missingFields, leakProblems } = await load("newsletter/edition.js");
const { buildEditionEmailHtml } = await load("newsletter/emailTemplate.js");
const { avisoCaixa, AVISO_CAIXA, temasMenu } = await load("site.js");
const { teaserOf, unmark } = await load("newsletter/teaser.js");
const { editionShareText, triggerLine } = await load("share.js");

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; console.log("  ok  " + nome); } catch (e) { console.error("FALHOU: " + nome + "\n" + e.message); process.exitCode = 1; } };
const { temas } = await load("site.js"); // temas reais do site: Radar (Brasil/Mundo) NÃO entra aqui
const get = (o, path) => path.reduce((a, k) => (a == null ? a : a[k]), o);
const build = (txt) => { const r = parseEdition(txt, temas); return { r, c: applyOps(EMPTY_CONTENT(), r.ops) }; };

// ---- 1. o botão "Copiar prompt" é idêntico ao arquivo .md
t("AI_PROMPT == PROMPT-EDICAO.md (rode npm run prompt:sync se falhar)", () => {
  assert.equal(AI_PROMPT, readFileSync(join(root, "PROMPT-EDICAO.md"), "utf8"));
});

// ---- 2. o formato descrito NO PROMPT é aceito pelo parser: todo campo cai no lugar certo
const bloco = AI_PROMPT.split("## 13.")[1].split("Regras do formato")[0];
const formato = bloco.slice(bloco.indexOf("Descoberta: o ponto cego da edição")).trim();
const CAMPOS = [
  ["pontoCego"], ["espelho", "texto"], ["espelho", "sub"], ["citacao", "frase"], ["citacao", "autor"], ["citacao", "fonte"],
  ["angulo", "tag"], ["angulo", "autor"], ["angulo", "titulo"], ["angulo", "dek"], ["angulo", "corpo"], ["angulo", "ideiaChave"], ["angulo", "paraLevar"], ["angulo", "fontes"],
  ...[0, 1, 2].flatMap((i) => ["tag", "titulo", "texto", "fontes"].map((k) => ["radar", i, k])),
  ["foraDeSerie", "numero"], ["foraDeSerie", "legenda"], ["foraDeSerie", "titulo"], ["foraDeSerie", "texto"], ["foraDeSerie", "conversa"], ["foraDeSerie", "fonte"],
  ["pausa", "texto"], ["pausa", "indicacao", "tipo"], ["pausa", "indicacao", "titulo"], ["pausa", "indicacao", "autor"], ["pausa", "indicacao", "porque"], ["pausa", "pergunta"],
];
for (const [nome, txt] of [["formato do PROMPT", formato], ["MODELO (botão Inserir modelo)", TEMPLATE]]) {
  t(`${nome}: todos os ${CAMPOS.length} campos são preenchidos`, () => {
    const { c } = build(txt);
    const vazios = CAMPOS.filter((p) => { const v = get(c, p); return v == null || v === "" || (Array.isArray(v) && !v.some((x) => (typeof x === "string" ? x.trim() : x && String(x.x || "").trim()))); });
    assert.deepEqual(vazios.map((p) => p.join(".")), []);
  });
}

// ---- 3. Radar: o caso que quebrou (fonte no lugar do título, nota 3 vazia) e variações
const base = `Descoberta: x\nAssunto: y\n# ESPELHO DO DIA\nPergunta: p?\nApoio: a\n# PONTO CEGO\nTema: Cultura\nTítulo: T\nLinha fina: l\nTexto:\nUm.\nIdeia-chave: i\nPara aplicar agora: l\nFontes:\n- A, Veículo (2020) https://a.com/1\n# NO RADAR\n`;
const nota = (n) => `Nota ${n}\nTítulo: Título ${n}\nTema: Brasil\nTexto: Texto ${n}.\nFontes:\n- Matéria ${n}, Folha (7/12) https://folha.com.br/${n}\n- Matéria ${n}b, G1 (7/12) https://g1.globo.com/${n}\n`;
const notaAntiga = (n) => `## Título ${n}\nTema: Brasil\nTexto: Texto ${n}.\nFontes:\n- Matéria ${n}, Folha (7/12) https://folha.com.br/${n}\n- Matéria ${n}b, G1 (7/12) https://g1.globo.com/${n}\n`;
// Cópia da tela do chat: some "#", "##", ">" e "- " (e às vezes vira "•")
const semMarcas = (txt, bullet = "") => txt.replace(/^#{1,4}\s+/gm, "").replace(/^>\s?/gm, "").replace(/^-\s+/gm, bullet);
const resto = `# FORA DE SÉRIE\nNúmero: 62%\nLegenda: l\nTítulo: t\nTexto: x\nConversa: c\nFonte: F, Veículo (2020) https://f.com/1\n# A PAUSA\nTexto: t\nTipo: Para ler\nTítulo: L\nAutor: A\nPor que: p\nPergunta: q?\n# CITAÇÃO DO DIA\nFrase: F.\nAutor: A (1900)\nFonte: F, Arquivo (1900) https://arquivo.org/0\n`;

t("Radar correto: cada nota fica com seu título, texto, ponto cego e 2 fontes", () => {
  const { c, r } = build(base + nota(1) + nota(2) + nota(3) + resto);
  for (const i of [0, 1, 2]) {
    assert.equal(c.radar[i].titulo, `Título ${i + 1}`);
    assert.equal(c.radar[i].texto, `Texto ${i + 1}.`);
    assert.equal(c.radar[i].fontes.length, 2);
  }
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(missingFields(c).filter((m) => /Radar/.test(m)), []);
});

t('Radar: linha "Fontes: A (7/12) · B (7/12)" depois do ponto cego NÃO vira título da nota seguinte (bug original)', () => {
  const txt = base + `Nota 1\nTítulo: Governador deixa o cargo\nTema: Política\nTexto: t1.\nFontes: Folha de S.Paulo (7/12) · SBT News (7/12)\nNota 2\nTítulo: Meta coloca agente de IA nas compras\nTema: Mundo\nTexto: t2.\nFontes: Reuters (7/12)\nNota 3\nTítulo: CCXP termina\nTema: Cultura\nTexto: t3.\nFontes: CNN Brasil (6/12)\n` + resto;
  const { c } = build(txt);
  assert.equal(c.radar[0].titulo, "Governador deixa o cargo");
  assert.deepEqual(c.radar[0].fontes, ["Folha de S.Paulo (7/12)", "SBT News (7/12)"]);
  assert.equal(c.radar[1].titulo, "Meta coloca agente de IA nas compras");
  assert.equal(c.radar[2].titulo, "CCXP termina");
  assert.equal(c.radar[2].texto, "t3.");
});

t("Radar: fontes coladas no fim do Texto (IA ignorou o molde) vão para o campo Fontes", () => {
  const txt = base + `Nota 1\nTítulo: A\nTema: Política\nTexto: t1. Fontes: OpenAI (5/12) https://openai.com/x ; AP (6/12) https://apnews.com/y\nNota 2\nTítulo: B\nTema: Cultura\nTexto: t2.\nNota 3\nTítulo: C\nTema: Mundo\nTexto: t3.\n` + resto;
  const { c } = build(txt);
  assert.equal(c.radar[0].texto, "t1.");
  assert.equal(c.radar[0].fontes.length, 2);
});

t("Radar: título solto (sem rótulo e sem ##) depois das fontes é recuperado, não vira fonte", () => {
  const txt = base + nota(1) + `Meta coloca agente nas compras\nTema: Mundo\nTexto: t2.\nFontes:\n- X, Y (7/12) https://x.com\n` + nota(3) + resto;
  const { r, c } = build(txt);
  assert.equal(c.radar[1].titulo, "Meta coloca agente nas compras");
  assert.deepEqual(c.radar[0].fontes.length, 2);
  assert.deepEqual(r.warnings, []);
});

t("Publicar bloqueado: título que é fonte, e mensagem diz qual campo e qual nota", () => {
  const c = applyOps(EMPTY_CONTENT(), [{ path: ["radar", 1, "titulo"], value: "Fontes: Folha (7/12)" }, { path: ["radar", 1, "texto"], value: "x" }]);
  const m = missingFields(c).filter((x) => /nota 2/.test(x));
  assert.ok(m.some((x) => /título parece ser uma fonte/.test(x)), m.join(" | "));
  assert.ok(m.some((x) => /falta o tema/.test(x)));
  assert.ok(!m.some((x) => /ponto cego/i.test(x)), "Radar não exige ponto cego");
  assert.ok(missingFields(c).some((x) => /nota 3: falta o título/.test(x)));
});


// ---- 3b. Cópia da tela do chat (sem ##, sem "-", bullets virando "•") e o molde antigo "## Título"
const verifica = (c, r) => {
  for (const i of [0, 1, 2]) {
    assert.equal(c.radar[i].titulo, `Título ${i + 1}`, `nota ${i + 1} título`);
    assert.equal(c.radar[i].texto, `Texto ${i + 1}.`);
    assert.equal(c.radar[i].fontes.length, 2, `nota ${i + 1} fontes`);
  }
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(missingFields(c).filter((m) => /Radar/.test(m)), []);
};
t("Radar: molde antigo com ## Título continua funcionando", () => { const { c, r } = build(base + notaAntiga(1) + notaAntiga(2) + notaAntiga(3) + resto); verifica(c, r); });
for (const [nome, b] of [['sem marcadores ("#", "-" somem)', ""], ['bullets viram "•"', "• "]]) {
  t(`Radar: cópia da tela do chat, ${nome}`, () => { const { c, r } = build(semMarcas(base + nota(1) + nota(2) + nota(3) + resto, b)); verifica(c, r); });
  t(`Radar: cópia do chat, molde antigo, títulos soltos, ${nome}`, () => { const { c, r } = build(semMarcas(base + notaAntiga(1) + notaAntiga(2) + notaAntiga(3) + resto, b)); verifica(c, r); });
}
t("Prompt inteiro copiado do chat (sem marcadores): os 38 campos continuam preenchidos e sem avisos", () => {
  for (const b of ["", "• "]) {
    const { c, r } = build(semMarcas(formato, b));
    const vazios = CAMPOS.filter((p) => { const v = get(c, p); return v == null || v === "" || (Array.isArray(v) && !v.some((x) => (typeof x === "string" ? x.trim() : x && String(x.x || "").trim()))); });
    assert.deepEqual(vazios.map((p) => p.join(".")), []);
    assert.deepEqual(r.warnings, []);
  }
});

// ---- 4. edição antiga com fontes coladas no ponto cego é consertada na leitura
t("normalizeContent separa fontes coladas em edições antigas (ex.: edição nº 009)", () => {
  const c = normalizeContent({ radar: [{ titulo: "T", texto: "x", pontoCego: "Encontrar uma falha. Fontes: OpenAI (5/12) https://openai.com/a ; AP (6/12) https://apnews.com/b" }] });
  assert.equal(c.radar[0].pontoCego, "Encontrar uma falha.");
  assert.equal(c.radar[0].fontes.length, 2);
});

// ---- 5. e-mail: fontes do Radar são links clicáveis e não há logo
t("E-mail: fontes do Radar clicáveis, sem logo, sem URL crua", () => {
  const { c } = build(base + nota(1) + nota(2) + nota(3) + resto);
  c.title = "Título"; c.angulo.dek = "d"; c.angulo.corpo = [{ t: "p", x: "Um." }];
  const html = buildEditionEmailHtml({ number: "010", edition_date: "2026-12-07", content: c }, { test: true });
  assert.ok(/<a href="https:\/\/folha\.com\.br\/1"[^>]*>Matéria 1, Folha \(7\/12\)<\/a>/.test(html), "link da fonte não encontrado");
  assert.ok(!/logo-email/.test(html), "logo ainda no e-mail");
  assert.ok(!/Fontes:[^<]*https?:\/\//.test(html.replace(/<a [^>]*>/g, "")), "URL crua no texto");
});


// ---- 6. Resposta REAL do GPT (edição nº 012): o que cai em cada campo e o que o painel precisa avisar
const real = readFileSync(join(root, "tests/fixtures/gpt-saida-legado-012.txt"), "utf8");
t("Resposta real do GPT: cada conteúdo cai no campo certo", () => {
  const { c, r } = build(real);
  assert.equal(c.pontoCego, "A distância não impede o cuidado. A falta de combinação, sim.");
  assert.equal(c.angulo.titulo, "Cuidar também é saber dividir");
  assert.equal(c.angulo.autor, "Redação Ponto Cego");
  assert.ok(c.angulo.corpo.some((b) => b.t === "h" && b.x === "A ajuda precisa ter endereço"));
  assert.equal(c.angulo.fontes.length, 3);
  assert.deepEqual(c.radar.map((x) => x.titulo), ["STF forma maioria sobre Lei da Dosimetria", "Malásia retoma busca pelo voo MH370", "Palmeiras conquista o pentacampeonato"]);
  assert.deepEqual(c.radar.map((x) => x.fontes.length), [2, 2, 2]);
  assert.equal(c.foraDeSerie.fonte, "National Institute on Aging — Long-Distance Caregiving");
  assert.equal(c.pausa.pergunta, "Que pequena ajuda faria diferença na rotina da sua família?");
  assert.deepEqual(leakProblems(c), [], "nenhum campo pode ter conteúdo de outro");
});
t("Resposta real do GPT: tema inventado na história mapeia; no Radar só Brasil/Mundo", () => {
  const { c, r } = build(real);
  assert.equal(c.angulo.tag, "Comportamento");
  // Radar é geográfico: Justiça/Esporte não viram Política/Cultura; ficam vazios com aviso para o editor escolher Brasil ou Mundo.
  assert.deepEqual(c.radar.map((x) => x.tag), ["", "Mundo", ""]);
  assert.ok(r.warnings.some((w) => /Justiça/.test(w) && /Brasil/.test(w)));
  assert.ok(r.warnings.some((w) => /Esporte/.test(w) && /Mundo/.test(w)));
});
t("Resposta real do GPT: assunto em CAIXA ALTA vira frase normal, com aviso", () => {
  const { r } = build(real);
  assert.equal(r.ed.subject, "Quem cuida de longe também pode fazer muito");
  assert.ok(r.warnings.some((w) => /CAIXA ALTA/.test(w)));
});
t("Resposta real do GPT: avisa número-contador, tipo inexistente e TODA fonte sem link", () => {
  const { r } = build(real);
  assert.ok(r.warnings.some((w) => /“01”.*contador/.test(w)));
  assert.ok(r.warnings.some((w) => /Reflexão/.test(w)));
  assert.equal(r.warnings.filter((w) => /sem link/.test(w)).length, 3 + 6 + 1);
});
t("Fonte sem link BLOQUEIA publicar/enviar; com link libera; edição já enviada não é barrada", () => {
  const { c } = build(real);
  c.title = "Cuidar também é saber dividir";
  assert.ok(missingFields(c).filter((m) => /sem link/.test(m)).length === 10);
  assert.equal(missingFields(c, { skipLinks: true }).filter((m) => /link/.test(m)).length, 0);
  const comLink = JSON.parse(JSON.stringify(c));
  let n = 0; const url = (f) => `${f} https://exemplo.com.br/${++n}`;
  comLink.angulo.fontes = comLink.angulo.fontes.map(url);
  comLink.radar.forEach((x) => { x.fontes = x.fontes.map(url); });
  comLink.foraDeSerie.fonte = url(comLink.foraDeSerie.fonte);
  ["Brasil", "Mundo", "Brasil"].forEach((tag, i) => { comLink.radar[i].tag = tag; });
  assert.deepEqual(missingFields(comLink), []);
});
t("E-mail da resposta real (com links): TODAS as fontes são links clicáveis", () => {
  const { c } = build(real);
  c.title = "Cuidar também é saber dividir";
  let n = 0; const url = (f) => `${f} https://exemplo.com.br/${++n}`;
  c.angulo.fontes = c.angulo.fontes.map(url); c.radar.forEach((x) => { x.fontes = x.fontes.map(url); }); c.foraDeSerie.fonte = url(c.foraDeSerie.fonte);
  const html = buildEditionEmailHtml({ number: "012", edition_date: "2026-12-07", content: c }, { test: true });
  const links = (html.match(/<a href="https:\/\/exemplo\.com\.br\/\d+"/g) || []).length;
  assert.equal(links, 10, "esperava 10 links de fonte no e-mail");
  assert.ok(!/logo-email/.test(html));
  assert.ok(!/Comportamento · /.test(html) || /O Ponto Cego · Comportamento/.test(html));
});

// ---- 7. Conteúdo no campo do outro: o painel precisa PEGAR
t("Detector: rótulo ou seção dentro de um campo é barrado", () => {
  const c = applyOps(EMPTY_CONTENT(), [
    { path: ["radar", 0, "texto"], value: "Resumo da nota.\nPonto cego: isto era de outro campo" },
    { path: ["angulo", "dek"], value: "Linha fina\nNO RADAR" },
    { path: ["pausa", "pergunta"], value: "Tema: Cultura" },
  ]);
  const l = leakProblems(c);
  assert.ok(l.some((x) => /nota 1: texto/.test(x) && /Ponto cego/.test(x)), l.join(" | "));
  assert.ok(l.some((x) => /Ponto Cego: dek/.test(x)));
  assert.ok(l.some((x) => /A Pausa: pergunta/.test(x)));
});

// ---- 8. Prompt e parser concordam sobre temas e tipos
t("Prompt: a tabela 'Justiça = Política...' é a MESMA do parser", () => {
  const linha = AI_PROMPT.split("\n").find((l) => l.startsWith("- Temas permitidos"));
  assert.ok(linha, "linha de temas não encontrada");
  const grupos = [...linha.matchAll(/([^.=]+?)\s=\s(Política|Tecnologia|Comportamento|Cultura|Mundo|Negócios)\./g)];
  assert.equal(grupos.length, 6);
  for (const [, lista, tema] of grupos) {
    const palavras = lista.replace(/^.*Escolha assim:\s*/, "").split(/,\s*| e /).map((x) => x.trim()).filter(Boolean);
    for (const w of palavras) assert.equal(mapTemaSinonimo(w), tema, `“${w}” deveria mapear para ${tema}`);
  }
});
t("Prompt: tem a regra de links, de nomes e de temas sensíveis", () => {
  for (const trecho of ["TODA fonte tem link clicável", "ATENÇÃO AOS NOMES", "12-B. TEMAS SENSÍVEIS", "nunca em CAIXA ALTA", "SEM CULPA"]) assert.ok(AI_PROMPT.includes(trecho), trecho);
});


// ---- 9. Formato novo (prompt v2.6): Descoberta + seção Ponto Cego + Radar sem ponto cego
const v26 = readFileSync(join(root, "tests/fixtures/gpt-saida-v26-014.txt"), "utf8");
t("Formato v2.6 (Descoberta, # PONTO CEGO, Radar com 4 campos): entra sem avisos e publicável", () => {
  const { c, r } = build(v26);
  c.title = c.angulo.titulo;
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.ignored, []);
  assert.equal(c.pontoCego, "A distância não impede o cuidado; tarefas sem dono deixam a ajuda invisível.");
  assert.equal(c.angulo.titulo, "A distância também pode cuidar");
  assert.ok(c.angulo.corpo.some((b) => b.t === "h" && b.x === "A ajuda precisa ter uma tarefa"));
  assert.equal(r.ed.subject, "Cuidar de longe também conta");
  assert.deepEqual(c.radar.map((x) => x.tag), ["Brasil", "Brasil", "Mundo"]);
  assert.deepEqual(c.radar.map((x) => x.fontes.length), [2, 2, 2]);
  assert.ok(c.radar.every((x) => !x.pontoCego), "Radar não pode ter ponto cego");
  assert.equal(c.foraDeSerie.numero, "≈ 75%");
  assert.deepEqual(leakProblems(c), []);
  assert.deepEqual(missingFields(c), []);
});
t("E-mail v2.6: kicker 'O Ponto Cego', 'A descoberta', Radar sem rótulo de ponto cego, 11 links, sem [corte]", () => {
  const { c } = build(v26);
  c.title = c.angulo.titulo;
  const html = buildEditionEmailHtml({ number: "014", edition_date: "2026-12-08", content: c }, { test: true });
  assert.ok(/O Ponto Cego · Comportamento/.test(html), "kicker da história principal");
  assert.ok(!/Ângulo Morto/i.test(html), "nome antigo no e-mail");
  assert.ok(!/>Ponto cego</.test(html), "Radar mostrando rótulo Ponto cego");
  assert.equal((html.match(/<a href="https:\/\/(?!ptcego)[^"]+"/g) || []).filter((x) => !/ptcego|campaign|sender/.test(x)).length, 11);
  assert.ok(!html.includes("[corte]") && !html.includes("logo-email"));
});
t("Formato antigo (IA ou edições antigas): '# ÂNGULO MORTO', 'Ponto cego:' no topo e dentro das notas continuam entrando; o do Radar é descartado com aviso", () => {
  const legado = readFileSync(join(root, "tests/fixtures/gpt-saida-legado-013.txt"), "utf8");
  const { c, r } = build(legado);
  assert.equal(c.pontoCego, "A distância não impede o cuidado; tarefas sem dono deixam a ajuda invisível.");
  assert.equal(c.angulo.titulo, "A distância também pode cuidar");
  assert.ok(c.radar.every((x) => !x.pontoCego));
  assert.equal(r.warnings.filter((w) => /Radar não tem/.test(w)).length, 3);
  assert.equal(r.warnings.filter((w) => !/Radar não tem|Brasil|Falta a Citação/.test(w)).length, 0);
});
t("Prompt: nomes novos (Ponto Cego, Descoberta), Radar com 4 campos e nenhuma menção ao nome antigo", () => {
  assert.ok(!/Ângulo Morto|ÂNGULO MORTO/.test(AI_PROMPT), "prompt ainda cita Ângulo Morto");
  for (const trecho of ["# PONTO CEGO", "Descoberta:", "O \"No Radar\" NÃO tem ponto cego", "estes 4 campos"]) assert.ok(AI_PROMPT.includes(trecho), trecho);
  assert.ok(!/Nota 1[\s\S]*?Ponto cego:[\s\S]*?Nota 2/.test(AI_PROMPT.split("## 13.")[1].split("Regras do formato")[0]), "molde do Radar com Ponto cego");
});

// ---- 10. Recado da IA, Radar geográfico, desfecho e "Para aplicar agora"
const completo = () => base + nota(1) + nota(2) + nota(3) + resto;
t("Recado da IA colado no texto é apagado com aviso; digitado à mão, bloqueia o envio", () => {
  const recado = "No trecho do corte, substitua a passagem inicial por esta versão, que também inclui a pergunta isolada exigida pelo prompt:";
  const { c, r } = build(completo().replace("Texto:\nUm.", `Texto:\nUm.\n${recado}\nDois.`));
  assert.deepEqual(c.angulo.corpo.map((b) => b.x), ["Um.", "Dois."]);
  assert.ok(r.warnings.some((w) => /recado da IA/.test(w)));
  c.angulo.corpo.push({ t: "p", x: recado });
  assert.ok(missingFields(c, { skipLinks: true }).some((m) => /recado da IA/.test(m)));
  assert.deepEqual(leakProblems({ angulo: { corpo: [{ t: "p", x: "O professor pediu que ela substitua o medo por curiosidade." }] } }), []);
});
t("Radar: tema fora de Brasil/Mundo e falta de manchete brasileira bloqueiam o envio", () => {
  const { c } = build(completo());
  c.radar[0].tag = "Comportamento"; c.radar[1].tag = "Mundo"; c.radar[2].tag = "Mundo";
  const m = missingFields(c);
  assert.ok(m.some((x) => /nota 1: o tema é “Comportamento”/.test(x)));
  assert.ok(m.some((x) => /falta a manchete do Brasil/.test(x)));
});
t("Radar: Brasil/Mundo entram mesmo sem serem temas da história; Negócios é tema da história", () => {
  const { c, r } = build(completo());
  assert.deepEqual(c.radar.map((x) => x.tag), ["Brasil", "Brasil", "Brasil"]);
  assert.ok(!r.warnings.some((w) => /falta a manchete do Brasil|não é um dos temas/.test(w)), r.warnings.join(" | "));
  const neg = build(base.replace("Tema: Cultura", "Tema: Negócios") + nota(1) + nota(2).replace("Tema: Brasil", "Tema: Mundo") + nota(3).replace("Tema: Brasil", "Tema: Mundo") + resto);
  assert.equal(neg.c.angulo.tag, "Negócios");
  assert.deepEqual(neg.c.radar.map((x) => x.tag), ["Brasil", "Mundo", "Mundo"]);
  assert.equal(mapTemaSinonimo("negócios"), "Negócios");
  assert.equal(mapTemaSinonimo("empresas"), "Negócios");
});
t("E-mail: desfecho vem dentro do Ponto Cego, antes do Radar; sem os nomes antigos", () => {
  const { c } = build(completo().replace("# FORA DE SÉRIE", "# DESFECHO DO PONTO CEGO"));
  assert.equal(c.foraDeSerie.numero, "62%");
  const html = buildEditionEmailHtml({ number: "015", edition_date: "2026-12-09", content: c }, { test: true });
  const d = html.indexOf("O desfecho do Ponto Cego"), a = html.indexOf("Para aplicar agora."), n = html.indexOf(">No Radar<");
  assert.ok(d > 0 && d < a && a < n, `${d} ${a} ${n}`);
  assert.ok(!/Fora de Série|Para levar hoje/.test(html));
});

// ---- 11. Citação do dia
const semCita = () => completo().split("# CITAÇÃO DO DIA")[0];
const comCitacao = (fonte) => semCita().replace("# PONTO CEGO", `# CITAÇÃO DO DIA\nFrase: “Uma frase.”\nAutor: Fulano (1900)\n${fonte}# PONTO CEGO`);
t("Citação do dia: entra sem aspas duplicadas e aparece no e-mail entre o Espelho e a história", () => {
  const { c, r } = build(comCitacao("Fonte: Discurso, Arquivo (1900) https://arquivo.org/1\n"));
  assert.equal(c.citacao.frase, "Uma frase.");
  assert.ok(!r.warnings.some((w) => /Citação/.test(w)), r.warnings.join(" | "));
  const html = buildEditionEmailHtml({ number: "016", edition_date: "2026-12-09", content: c }, { test: true });
  const q = html.indexOf(">Citação do dia<");
  assert.ok(q > html.indexOf(">Espelho do Dia<") && q < html.indexOf("O Ponto Cego ·"));
  assert.ok(html.includes('href="https://arquivo.org/1"'));
});
t("Citação do dia: sem link não envia; edição sem citação continua saindo, com aviso ao colar", () => {
  const { c } = build(comCitacao(""));
  assert.ok(missingFields(c).some((m) => /Citação do dia: falta a fonte/.test(m)));
  const sem = build(semCita());
  assert.ok(sem.r.warnings.some((w) => /Falta a Citação/.test(w)));
  assert.ok(!missingFields(sem.c).some((m) => /Citação/.test(m)));
  assert.ok(!buildEditionEmailHtml({ number: "016", edition_date: "2026-12-09", content: sem.c }, { test: true }).includes(">Citação do dia<"));
});

const FR = ["Frase: Poupe tanto quanto ganha.", "Autor: Fulano (1757), tradução nossa", "Fonte: Memórias, Arquivo (2012) https://arquivo.org/9"];
for (const [nome, bloco] of [["normal", "\n\n# CITAÇÃO DO DIA\n" + FR.join("\n")], ["sem #", "\nCITAÇÃO DO DIA\n" + FR.join("\n")], ["tudo na mesma linha", " CITAÇÃO DO DIA " + FR.join(" ")],
  ["cabeçalho grudado no Frase", "\nCITAÇÃO DO DIA " + FR.join("\n")], ["sem cabeçalho", "\n" + FR.join("\n")]]) {
  t(`Citação colada (${nome}): não vaza para o Espelho do Dia`, () => {
    const { c } = build(semCita().replace("Apoio: a", "Apoio: a" + bloco));
    assert.equal(c.espelho.sub, "a");
    assert.deepEqual(c.citacao, { frase: "Poupe tanto quanto ganha.", autor: "Fulano (1757), tradução nossa", fonte: "Memórias, Arquivo (2012) https://arquivo.org/9" });
    assert.equal(c.angulo.titulo, "T");
  });
}
t("Rascunho já salvo com a citação dentro do Apoio se conserta sozinho", () => {
  const c = normalizeContent({ espelho: { texto: "p?", sub: "A plateia participa.\nCITAÇÃO DO DIA\n" + FR.join("\n") } });
  assert.equal(c.espelho.sub, "A plateia participa.");
  assert.equal(c.citacao.frase, "Poupe tanto quanto ganha.");
  assert.equal(c.citacao.fonte, "Memórias, Arquivo (2012) https://arquivo.org/9");
  assert.deepEqual(leakProblems(c), []);
});

t("Aviso de caixa pede para salvar o remetente explícito nos contatos", () => {
  assert.ok(AVISO_CAIXA.includes("salve edicao@ptcego.com.br nos seus contatos"));
  assert.ok(avisoCaixa("oi@ptcego.com.br").includes("salve oi@ptcego.com.br nos seus contatos"));
  assert.ok(AVISO_CAIXA.includes("Spam/Promoções") && AVISO_CAIXA.includes("Não é spam"));
});

t("Menu não mostra seção vazia: Política fora até ter edição, tema continua existindo", () => {
  assert.ok(!temasMenu.some((x) => x.id === "politica"));
  assert.ok(temas.some((x) => x.id === "politica"));
});

t("Teaser: fontes da história e do Radar públicas, desfecho continua fora", () => {
  const e = { id: "015", date: "2026-12-10", readMin: 6, espelho: { texto: "q?", sub: "" },
    angulo: { titulo: "T", dek: "d", corpo: [{ t: "p", x: "Um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze." }], ideiaChave: "segredo", fontes: ["Estudo, Revista (2020) https://exemplo.com/estudo"] },
    radar: [{ tag: "Brasil", titulo: "Nota", texto: "texto trancado", fontes: ["Matéria, Veículo (2026) https://exemplo.com/nota"] }],
    foraDeSerie: { numero: "99%", legenda: "l", titulo: "t", texto: "resolução", fonte: "Fonte do desfecho https://exemplo.com/desfecho" },
    pausa: { texto: "", pergunta: "", indicacao: { tipo: "Para ler" } } };
  const tz = teaserOf(e);
  assert.deepEqual(tz.angulo.fontes, e.angulo.fontes);
  assert.deepEqual(tz.radar[0].fontes, e.radar[0].fontes);
  assert.equal(tz.radar[0].texto, "");
  assert.equal(tz.angulo.ideiaChave, "");
  assert.ok(!JSON.stringify(tz).includes("exemplo.com/desfecho"));
});

t("Radar fora do arquivo: edição anterior a 10/12/2026 sai sem Radar no teaser e na leitura completa", () => {
  const e = { id: "004", date: "2026-09-29", readMin: 6, espelho: { texto: "q?", sub: "" },
    angulo: { titulo: "T", dek: "d", corpo: [{ t: "p", x: "Um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze." }], fontes: [] },
    radar: [{ tag: "Brasil", titulo: "Notícia de dezembro", texto: "x", fontes: ["Veículo (2026) https://exemplo.com/nota"] }],
    foraDeSerie: {}, pausa: { indicacao: {} } };
  assert.deepEqual(teaserOf(e).radar, []);
  assert.deepEqual(unmark(e).radar, []);
});

t("Radar fica: edição de 10/12/2026 mantém o Radar no teaser e na leitura completa", () => {
  const e = { id: "016", date: "2026-12-10", readMin: 6, espelho: { texto: "q?", sub: "" },
    angulo: { titulo: "T", dek: "d", corpo: [{ t: "p", x: "Um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze." }], fontes: [] },
    radar: [{ tag: "Brasil", titulo: "Nota do dia", texto: "x", fontes: ["Veículo (2026) https://exemplo.com/nota"] }],
    foraDeSerie: {}, pausa: { indicacao: {} } };
  assert.equal(teaserOf(e).radar[0].titulo, "Nota do dia");
  assert.equal(unmark(e).radar[0].titulo, "Nota do dia");
});

rmSync(tmp, { recursive: true, force: true });
console.log(`\n${ok} testes ok${process.exitCode ? ", COM FALHAS" : ""}`);
// ---- Filtro anti-erro de estagiário: frase visível repetida na mesma página
t("nenhuma página repete a mesma frase de confirmação/cadastro", () => {
  const arquivos = ["pages/assinar.js", "pages/index.js", "components/SubscribeBox.js", "lib/site.js"];
  const frases = ["Você confirma em 1 clique", "Grátis, sem spam"];
  for (const f of arquivos) {
    const txt = readFileSync(join(root, f), "utf8");
    for (const frase of frases) {
      const n = txt.split(frase).length - 1;
      assert.ok(n <= 1, f + " repete: " + frase);
    }
  }
  const assinar = readFileSync(join(root, "pages/assinar.js"), "utf8");
  assert.ok(!assinar.includes("Você confirma em 1 clique"), "assinar.js duplica o aviso do SubscribeBox");
});

// ---- Filtro anti-erro de estagiário: selo/cidade pertence à história de baixo
t("empresas: divisória antes do selo, título sem filete próprio", () => {
  const page = readFileSync(join(root, "pages/empresas.js"), "utf8");
  const css = readFileSync(join(root, "styles/globals.css"), "utf8");
  assert.ok(page.includes("empresa-historia"), "artigo da empresa sem classe própria");
  assert.ok(page.indexOf("empresa-selo") < page.indexOf("<h2>"), "selo precisa vir antes do título da mesma história");
  assert.ok(css.includes(".about.texto.empresa-historia{border-top:1px solid var(--rule)"), "divisória precisa ficar no artigo, antes do selo");
  assert.ok(css.includes(".about.texto.empresa-historia h2{border-top:0"), "título não pode ter filete depois do selo");
});

t("empresas: compartilhar WhatsApp abre direto na história, texto uma vez e URL separada", () => {
  const page = readFileSync(join(root, "pages/empresas.js"), "utf8");
  const detail = readFileSync(join(root, "pages/empresas/[id].js"), "utf8");
  assert.ok(page.includes("id={e.id}"), "cada história precisa de âncora própria");
  assert.ok(page.includes('"/empresas/" + e.id') || page.includes("/empresas/${e.id}"), "compartilhar precisa apontar para a história da empresa");
  assert.ok(page.includes('\\n\\n'), "URL do WhatsApp precisa ir separada do texto");
  assert.ok(!page.includes('e.compartilhar + " https://www.ptcego.com.br/empresas")'), "não pode compartilhar só a página geral");
  assert.ok(detail.includes("title={e.titulo}"), "prévia precisa do título da empresa");
  assert.ok(detail.includes("description={e.compartilhar"), "prévia precisa da descrição da empresa");
  assert.ok(detail.includes('path={"/empresas/" + e.id}'), "og:url precisa ser da história");
});

// ---- Filtro anti-erro de estagiário: "Também na edição" não espreme no celular
t("gate-teasers: fontes na coluna do texto, sem espremer a grade", () => {
  const css = readFileSync(join(root, "styles/globals.css"), "utf8");
  assert.ok(css.includes("grid-template-columns:auto minmax(0,1fr)"), "coluna do texto precisa poder encolher");
  assert.ok(css.includes(".gt-src{display:block;grid-column:2;min-width:0;"), "fontes precisam ficar na coluna do texto, não na do cadeado");
  assert.ok(!css.includes(".gate-teasers{overflow-wrap:anywhere}"), "overflow-wrap:anywhere espreme a grade no celular");
});

// ---- Contágio, parte 1: mandar a pergunta para um amigo no WhatsApp
t("compartilhar edição: mensagem leva a pergunta, pede a resposta e separa o link", () => {
  const msg = editionShareText({
    title: "O 9 que parece desconto",
    pergunta: "Preço terminado em 9 é sempre mais barato?",
    permalink: "https://www.ptcego.com.br/edicoes/026",
    min: 6,
  });
  assert.ok(msg.startsWith("Eu li esta pergunta no Ponto Cego e lembrei de você:"));
  assert.ok(msg.includes("\n\nPreço terminado em 9 é sempre mais barato?\n\n"));
  assert.ok(msg.includes("Qual é a sua resposta? https://www.ptcego.com.br/edicoes/026?utm_source=whatsapp&utm_medium=compartilhar"));
  const bar = readFileSync(join(root, "components/ShareBar.js"), "utf8");
  assert.ok(bar.includes("Você percebeu o ponto cego?"), "ShareBar precisa da chamada do Contágio");
  assert.ok(bar.includes("Mandar a pergunta no WhatsApp"), "botão precisa dizer a pessoa certa e a ação");
  const view = readFileSync(join(root, "components/EditionView.js"), "utf8");
  assert.ok(view.includes("pergunta={e.espelho?.texto"), "edição precisa passar a pergunta do espelho");
});

// ---- Contágio, parte 2: gatilho de uma linha no fim da edição
t("gatilho: cena do dia a dia sai da própria edição, uma linha só", () => {
  assert.equal(triggerLine({ title: "O 9 que parece desconto", pergunta: "Preço terminado em 9 é sempre mais barato?" }),
    "Da próxima vez que um preço terminar em 9, lembra desta pergunta.");
  assert.equal(triggerLine({ pergunta: "Você pagaria isso no Pix sem sentir?" }),
    "Da próxima vez que pagar no Pix sem sentir, lembra desta edição.");
  assert.equal(triggerLine({ title: "Um tema qualquer" }),
    "Da próxima vez que essa cena aparecer no seu dia, lembra desta pergunta.");
  const bar = readFileSync(join(root, "components/ShareBar.js"), "utf8");
  assert.ok(bar.includes("triggerLine({ title, pontoCego, pergunta })"), "ShareBar precisa mostrar o gatilho no fim da edição");
});
