// "Sugerir assunto" e "Sugerir livro": montam um pedido pronto para colar numa IA, já com o histórico das edições
// (o que já saiu, equilíbrio de temas, livros já indicados). Função pura, sem React e sem banco: recebe as linhas de `editions`.
import { normalizeContent } from "./edition";

const TEMAS = ["Política", "Tecnologia", "Comportamento", "Cultura", "Mundo", "Negócios"];
const clip = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };

/** Resumo de uma linha de `editions`: número, tema, título, ponto cego e a indicação da Pausa. */
export function summarize(row) {
  const e = normalizeContent(row.content);
  const ind = e.pausa?.indicacao || {};
  return {
    number: row.number,
    tema: e.angulo?.tag || e.tag || "",
    titulo: e.angulo?.titulo || e.title || row.subject || "",
    pontoCego: e.pontoCego || "",
    indTipo: ind.tipo || "",
    indTitulo: ind.titulo || "",
    indAutor: ind.autor || "",
  };
}

export function brasiliaHoje(date = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(date);
}

function temasRecentes(items, n = 14) {
  const rec = items.slice(0, n);
  const cont = Object.fromEntries(TEMAS.map((t) => [t, 0]));
  rec.forEach((i) => { const t = TEMAS.find((x) => x.toLowerCase() === String(i.tema).toLowerCase()); if (t) cont[t]++; });
  return { total: rec.length, cont };
}

/**
 * @param {object} p
 * @param {"assunto"|"livro"} p.kind
 * @param {object[]} p.rows       linhas de `editions` (mais recentes primeiro), sem a edição que está sendo editada
 * @param {object} [p.context]    { titulo, tema, pontoCego } da edição aberta no editor (usado no livro)
 * @param {Date} [p.now]
 */
export function buildSuggestPrompt({ kind, rows, context = {}, now = new Date() }) {
  const items = (rows || []).map(summarize);
  const hoje = brasiliaHoje(now);
  return kind === "livro" ? livro(items, context, hoje) : assunto(items, hoje);
}

function assunto(items, hoje) {
  const rec = temasRecentes(items);
  const hist = items.slice(0, 40).map((i) => `- nº ${i.number}${i.tema ? " · " + i.tema : ""} · ${clip(i.titulo, 90)}`).join("\n") || "- (nenhuma edição ainda)";
  const bal = rec.total
    ? `Nas últimas ${rec.total} edições: ${TEMAS.map((t) => `${t} ${rec.cont[t]}`).join(", ")}. Dê preferência aos temas menos usados, sem forçar um assunto fraco só para equilibrar.`
    : "Ainda não há histórico: varie os temas.";
  return `# PEDIDO: SUGERIR O ASSUNTO DE HOJE (PONTO CEGO)

Você faz a pauta do Ponto Cego, newsletter de não ficção. Cada edição traz uma história real que o leitor acha que conhece e um detalhe que ele nunca tinha visto: o ponto cego. Hoje é ${hoje}.

## O que fazer
1. Use a busca na web. Veja o que está mais comentado hoje no Brasil e no mundo: buscas em alta e manchetes de veículos diferentes.
2. Proponha 5 assuntos para o Ponto Cego de hoje (a história principal da edição), cada um com uma história concreta para abrir e um ponto cego genuíno: aquele em que quase todo mundo discute o óbvio e existe um mecanismo, um detalhe ou uma pergunta que ninguém olha.
3. Cada fato citado precisa estar em pelo menos duas fontes atuais e independentes. Nunca invente número, data, citação, personagem ou link. Se não tiver certeza, deixe a opção de fora.

## Evite
- Fofoca, tragédia em andamento com vítimas recentes e disputa partidária do dia.
- Repetir assunto ou ângulo que já saiu (lista abaixo).
- Tomar partido em política: apresente fatos e mecanismos.
- Tratar tema íntimo (família, saúde, envelhecimento, luto, dinheiro) com culpa, drama ou diagnóstico. Se o assunto for sensível, proponha um ângulo acolhedor, que dê ao leitor uma saída pequena e concreta.

## Equilíbrio de temas
${bal}
Temas permitidos: ${TEMAS.join(", ")}.

## Já publicados (não repetir assunto nem ângulo)
${hist}

## Formato da resposta
Sem tabelas, sem bloco de código, sem emojis. Para cada opção:

Opção 1
Tema: (Política, Tecnologia, Comportamento, Cultura ou Mundo)
Título provisório: título curto e magnético
Cena de abertura: quem, onde, fazendo o quê, em uma frase com um detalhe específico
Versão conhecida: o que todo mundo acredita sobre isso
A pergunta que ninguém fez: a pergunta que desmonta a versão conhecida
Por que hoje: o que torna o assunto atual
Fontes para conferir: duas fontes atuais (com link só se ele existir)

(repita para as opções 2 a 5)

Ao final, escreva: Minha recomendação: opção N, porque ... (duas frases).

Depois de escolher, copie o Tema e a Cena de abertura para o campo "Tema de hoje" das instruções da edição.`;
}

function livro(items, ctx, hoje) {
  const usados = items.filter((i) => i.indTitulo);
  const lista = usados.map((i) => `- ${i.indTitulo}${i.indAutor ? " (" + i.indAutor + ")" : ""}${i.indTipo && i.indTipo !== "Para ler" ? " · " + i.indTipo : ""}`).join("\n") || "- (nenhuma indicação ainda)";
  const titulo = clip(ctx.titulo, 140), pc = clip(ctx.pontoCego, 220), tema = clip(ctx.tema, 40);
  const edicao = titulo || pc
    ? `Edição de hoje:\nTítulo: ${titulo || "(ainda sem título)"}${tema ? "\nTema: " + tema : ""}${pc ? "\nDescoberta: " + pc : ""}\n\nO livro deve conversar com essa ideia por outro caminho: abre uma porta, não repete a tese da edição.`
    : "A edição de hoje ainda não tem assunto definido. Sugira livros variados e bons para qualquer leitor curioso.";
  return `# PEDIDO: SUGERIR O LIVRO DA PAUSA (PONTO CEGO)

Você cuida da seção A Pausa do Ponto Cego, newsletter de não ficção: um fechamento humano com UMA indicação de leitura e uma pergunta pessoal. Hoje é ${hoje}.

${edicao}

## Regras
- Proponha 5 livros que EXISTEM de verdade e que o leitor brasileiro consiga encontrar em português. Informe a editora da edição brasileira só se tiver certeza.
- Nunca invente título, autor, ano ou editora. Se não tiver certeza de algum dado, deixe o livro de fora e escolha outro.
- Não-ficção acessível, de leitura prazerosa (comportamento, ciência, história, economia, tecnologia, cultura). Evite autoajuda e livros que só repetem uma ideia em 300 páginas.
- Varie autores e épocas. Não repita nenhum já indicado (lista abaixo).

## Já indicados (não repetir título nem autor)
${lista}

## Formato da resposta
Sem tabelas, sem bloco de código, sem emojis. Para cada opção, use exatamente estes campos:

Opção 1
Tipo: Para ler
Título: título do livro
Autor: Nome do autor, ano
Por que: o motivo objetivo da indicação, até 25 palavras
Pergunta: uma pergunta pessoal, de uma frase (até 22 palavras), que o leitor responda em uma linha por e-mail; nada de sim ou não
Onde achar: editora da edição brasileira (só se tiver certeza)

(repita para as opções 2 a 5)

Ao final, escreva: Minha recomendação: opção N, porque ... (duas frases).

${ctx.livre
    ? "Depois de escolher, use a indicação e a pergunta no fim do texto da edição (este formato não tem a seção A Pausa)."
    : 'Depois de escolher, cole só as linhas Tipo, Título, Autor, Por que e Pergunta, sob o título "# A PAUSA", em "Colar edição inteira" (com "Substituir tudo" desmarcado).'}`;
}
