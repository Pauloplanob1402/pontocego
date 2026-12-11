// "Chavinha de áudio" do Ponto Cego: lê a edição com a voz do próprio aparelho do leitor
// (speechSynthesis do navegador). Custo zero: sem serviço pago, sem API externa e sem baixar modelo de voz.
// Mesma engenharia da chavinha do Sem Mimimi, adaptada ao Ponto Cego:
// - Lê o que ESTÁ NA TELA, na hora do toque. Por isso respeita o muro sozinho: quem ainda não
//   assinou ouve só o trecho aberto; o assinante ouve a edição completa (que chega depois, por /api/leitura).
// - Funciona nos dois formatos (livre e o de seções), porque não depende do formato dos dados.
// - Ouve os nomes das seções ("Espelho do Dia", "No Radar"...), para quem está de olho na estrada saber onde está.
// - Não ouve botões, fontes, links, navegação, compartilhar nem o cadastro.
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../lib/analytics";

const CHAVE_VOZ = "ponto-cego-voz";

// O que se ouve, na ordem em que aparece na página.
const OUVIR = "h1, h2, h3, p, blockquote, figcaption, .kicker, .lv-tag, .lv-pc-label, .lv-ideia-label, .pb-label, .stat, .tag";
// O que nunca se ouve.
const PULAR = [
  ".ouvir-edicao", ".reader-hi", ".lt-meta", ".lt-byline", ".pilot",
  "button", ".lt-acts", ".lt-act", ".lt-src", ".fonte", ".lt-note-src",
  ".lt-share", ".lt-assina", ".lt-nav", ".lt-related", ".lt-all", ".lt-reply a",
  ".gate-card", ".gate-teasers", "nav", "form", "script", "style",
].join(", ");

function limparParaOuvir(texto) {
  return String(texto || "")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\[\d+\]/g, " ")
    .replace(/\bnº\s*/gi, "número ")
    .replace(/≈\s*/g, "cerca de ")
    .replace(/R\$\s*/g, "reais ")
    .replace(/(\d)\s*%/g, "$1 por cento")
    .replace(/[●•→←]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Quebra em frases curtas: o Chrome corta falas muito longas no meio.
function emFrases(blocos) {
  const frases = [];
  for (const bloco of blocos) {
    const limpo = limparParaOuvir(bloco);
    if (!limpo) continue;
    const partes = limpo.match(/[^.!?…]+[.!?…]+["”']?|[^.!?…]+$/g) || [limpo];
    for (const parte of partes) {
      let resto = parte.trim();
      while (resto.length > 180) {
        let corte = resto.lastIndexOf(" ", 180);
        if (corte < 80) corte = 180;
        frases.push(resto.slice(0, corte).trim());
        resto = resto.slice(corte).trim();
      }
      if (resto) frases.push(resto);
    }
  }
  return frases;
}

// Rótulos de seção ganham um ponto final, para a voz fazer a pausa antes do texto.
function comPausa(texto) {
  return /[.!?…:]$/.test(texto) ? texto : `${texto}.`;
}

/** Tira o texto da edição que está na tela, em ordem, sem botões, fontes nem navegação. */
function blocosDaPagina(alvo) {
  if (typeof document === "undefined") return [];
  const artigo = alvo && alvo.closest ? alvo.closest("article") : null;
  if (!artigo) return [];
  const copia = artigo.cloneNode(true);
  copia.querySelectorAll(PULAR).forEach((el) => el.remove());
  const blocos = [];
  copia.querySelectorAll(OUVIR).forEach((el) => {
    // Texto de um elemento dentro de outro que já será lido (ex.: o <p> dentro do destaque) não se repete.
    if (el.parentElement && el.parentElement.closest(OUVIR)) return;
    const texto = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!texto || /^https?:\/\//i.test(texto) || /^fontes?\s*:/i.test(texto)) return;
    blocos.push(comPausa(texto));
  });
  return blocos;
}

// O navegador não diz o gênero da voz; classificamos pelo nome conhecido dela.
const NOMES_FEMININOS = [
  "luciana", "maria", "francisca", "camila", "vitoria", "fernanda", "juliana", "aline", "raquel", "leticia",
  "beatriz", "helena", "joana", "ines", "catarina", "elisa", "clara", "laura", "sofia", "alice", "manuela",
  "valentina", "isabela", "isabella", "gabriela", "amanda", "bruna", "carla", "patricia", "renata", "tatiana",
  "vanessa", "priscila", "debora", "simone", "cristina", "adriana", "fabiana", "mariana", "paula", "sara",
  "sarah", "eva", "rosa", "ana", "lia", "zoe", "thalita", "yara",
];
const NOMES_MASCULINOS = [
  "daniel", "felipe", "ricardo", "antonio", "carlos", "joao", "pedro", "lucas", "rafael", "bruno", "andre",
  "marcos", "paulo", "rodrigo", "fernando", "gustavo", "thiago", "tiago", "eduardo", "marcelo", "alexandre",
  "roberto", "jorge", "luis", "luiz", "miguel", "arthur", "artur", "bernardo", "heitor", "davi", "gabriel",
  "samuel", "enzo", "nicolas", "caio", "vinicius", "leonardo", "matheus", "mateus", "henrique", "guilherme",
  "diego", "fabio", "sergio", "renato", "mauricio", "claudio", "flavio", "julio", "cesar", "otavio", "hugo", "igor",
];

function semAcento(texto) {
  return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function generoDaVoz(voz) {
  const nome = semAcento(voz && voz.name);
  if (/\b(female|feminina|mulher)\b/.test(nome)) return "feminina";
  if (/\b(male|masculina|homem)\b/.test(nome)) return "masculina";
  const palavras = nome.split(/[^a-z]+/).filter(Boolean);
  if (palavras.some((p) => NOMES_FEMININOS.includes(p))) return "feminina";
  if (palavras.some((p) => NOMES_MASCULINOS.includes(p))) return "masculina";
  return null;
}

function notaDaVoz(v) {
  let n = 0;
  if (/google/i.test(v.name)) n += 3;
  if (/microsoft/i.test(v.name)) n += 2;
  if (/natural|neural|online/i.test(v.name)) n += 2;
  if (v.localService) n += 1;
  if (v.default) n += 1;
  return n;
}

function vozesPtBr() {
  const vozes = window.speechSynthesis.getVoices() || [];
  const pt = vozes.filter((v) => /^pt[-_]BR/i.test(v.lang));
  const candidatas = (pt.length ? pt : vozes.filter((v) => /^pt/i.test(v.lang)))
    .slice()
    .sort((a, b) => notaDaVoz(b) - notaDaVoz(a));
  return {
    feminina: candidatas.find((v) => generoDaVoz(v) === "feminina") || null,
    masculina: candidatas.find((v) => generoDaVoz(v) === "masculina") || null,
    reserva: candidatas[0] || null,
  };
}

export default function OuvirEdicao({ numero, locked = false }) {
  const [suporta, setSuporta] = useState(null); // null = ainda não sabe (página do servidor)
  const [estado, setEstado] = useState("parado"); // parado | ouvindo | pausado
  const [velocidade, setVelocidade] = useState(1);
  const [generos, setGeneros] = useState({ feminina: false, masculina: false });
  const [generoVoz, setGeneroVoz] = useState(null);
  const [progresso, setProgresso] = useState(null); // { atual, total }
  const [destaque, setDestaque] = useState(false); // veio do e-mail com ?ouvir=1
  const caixaRef = useRef(null);
  const frasesRef = useRef([]);
  const indiceRef = useRef(0);
  const velocidadeRef = useRef(1);
  const generoVozRef = useRef(null);
  const geracaoRef = useRef(0); // invalida callbacks de uma leitura já parada
  const falaAtualRef = useRef(null); // sem referência viva o Chrome coleta a fala e o onend some
  const estadoRef = useRef("parado");
  const vigiaRef = useRef(null);

  useEffect(() => {
    const ok = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    setSuporta(ok);
    if (ok && new URLSearchParams(window.location.search).get("ouvir") === "1") {
      // Veio do "Ouvir esta edição" do e-mail. A voz só começa com um toque (regra do navegador),
      // então a chavinha fica em destaque esperando o toque, sem fingir que já está tocando.
      setDestaque(true);
      setTimeout(() => {
        if (caixaRef.current) caixaRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
    }
    if (ok) {
      atualizarVozes();
      window.speechSynthesis.onvoiceschanged = atualizarVozes;
    }
    return () => {
      geracaoRef.current += 1;
      pararVigia();
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  // Trocou de edição (anterior/próxima) com a voz tocando: para, para não ler a edição errada.
  useEffect(() => () => { if (estadoRef.current !== "parado") parar(); }, [numero]);

  function atualizarVozes() {
    const disponiveis = vozesPtBr();
    setGeneros({ feminina: Boolean(disponiveis.feminina), masculina: Boolean(disponiveis.masculina) });
    let escolha = generoVozRef.current;
    if (!escolha) {
      try { escolha = window.localStorage.getItem(CHAVE_VOZ); } catch (e) { /* sem armazenamento: segue */ }
    }
    if (escolha !== "feminina" && escolha !== "masculina") escolha = null;
    if (escolha && !disponiveis[escolha]) escolha = null;
    if (!escolha) {
      escolha = generoDaVoz(disponiveis.reserva)
        || (disponiveis.feminina ? "feminina" : disponiveis.masculina ? "masculina" : null);
    }
    generoVozRef.current = escolha;
    setGeneroVoz(escolha);
  }

  function mudarEstado(novo) {
    estadoRef.current = novo;
    setEstado(novo);
  }

  // O Chrome às vezes congela a leitura no meio sem avisar. Um resume() periódico destrava.
  function iniciarVigia() {
    pararVigia();
    vigiaRef.current = setInterval(() => {
      if (estadoRef.current === "ouvindo" && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 5000);
  }

  function pararVigia() {
    if (vigiaRef.current) clearInterval(vigiaRef.current);
    vigiaRef.current = null;
  }

  function falarProxima(geracao) {
    if (geracao !== geracaoRef.current) return;
    const frases = frasesRef.current;
    if (indiceRef.current >= frases.length) {
      falaAtualRef.current = null;
      pararVigia();
      mudarEstado("parado");
      setProgresso(null);
      indiceRef.current = 0;
      trackEvent("audio_edicao_fim", { edicao: numero, origem: locked ? "trecho" : "completa" });
      return;
    }
    setProgresso({ atual: indiceRef.current + 1, total: frases.length });
    const fala = new SpeechSynthesisUtterance(frases[indiceRef.current]);
    fala.lang = "pt-BR";
    fala.rate = velocidadeRef.current;
    const disponiveis = vozesPtBr();
    const voz = (generoVozRef.current && disponiveis[generoVozRef.current]) || disponiveis.reserva;
    if (voz) fala.voice = voz;
    let avancou = false;
    const avancar = () => {
      if (avancou || geracao !== geracaoRef.current) return;
      avancou = true;
      indiceRef.current += 1;
      falarProxima(geracao);
    };
    fala.onend = avancar;
    fala.onerror = (e) => {
      if (e.error === "canceled" || e.error === "interrupted") return;
      avancar();
    };
    falaAtualRef.current = fala;
    window.speechSynthesis.speak(fala);
  }

  function ouvir() {
    if (!suporta) return;
    if (estado === "pausado") {
      window.speechSynthesis.resume();
      mudarEstado("ouvindo");
      iniciarVigia();
      return;
    }
    const blocos = blocosDaPagina(caixaRef.current);
    if (numero) blocos.unshift(`Ponto Cego, edição número ${numero}.`);
    if (locked) blocos.push("Aqui termina o trecho aberto. Para ouvir a edição completa, deixe seu e-mail logo abaixo do texto. É de graça.");
    frasesRef.current = emFrases(blocos);
    if (!frasesRef.current.length) return;
    indiceRef.current = 0;
    geracaoRef.current += 1;
    window.speechSynthesis.cancel();
    trackEvent("audio_edicao_ouvir", { edicao: numero, origem: destaque ? "email" : "site" });
    mudarEstado("ouvindo");
    iniciarVigia();
    // Depois de um cancel(), alguns navegadores engolem o speak() imediato.
    setTimeout(() => falarProxima(geracaoRef.current), 60);
  }

  function pausar() {
    window.speechSynthesis.pause();
    mudarEstado("pausado");
  }

  function parar() {
    geracaoRef.current += 1;
    pararVigia();
    falaAtualRef.current = null;
    window.speechSynthesis.cancel();
    indiceRef.current = 0;
    setProgresso(null);
    mudarEstado("parado");
  }

  function trocarVelocidade(v) {
    const nova = Number(v);
    setVelocidade(nova);
    velocidadeRef.current = nova; // vale da próxima frase em diante
  }

  function trocarVoz(genero) {
    if (genero !== "feminina" && genero !== "masculina") return;
    generoVozRef.current = genero;
    setGeneroVoz(genero);
    try { window.localStorage.setItem(CHAVE_VOZ, genero); } catch (e) { /* vale só nesta visita */ }
    if (estadoRef.current === "ouvindo" && frasesRef.current.length) {
      // Repete a frase atual já na voz nova, sem perder o lugar na edição.
      geracaoRef.current += 1;
      window.speechSynthesis.cancel();
      const geracao = geracaoRef.current;
      setTimeout(() => falarProxima(geracao), 60);
    }
  }

  if (suporta === null) return null;
  if (!suporta) {
    return (
      <div className="ouvir-edicao" ref={caixaRef}>
        <p className="ouvir-edicao-aviso">Seu navegador não lê em voz alta. O texto completo está logo abaixo.</p>
      </div>
    );
  }

  return (
    <div className={`ouvir-edicao${destaque ? " is-destaque" : ""}`} id="ouvir-edicao" ref={caixaRef}>
      <div className="ouvir-edicao-linha">
        {estado !== "ouvindo" ? (
          <button type="button" className="ouvir-edicao-botao principal" onClick={ouvir}>
            {estado === "pausado" ? "▶ Continuar ouvindo" : "🎧 Ouvir esta edição"}
          </button>
        ) : (
          <button type="button" className="ouvir-edicao-botao principal" onClick={pausar}>⏸ Pausar</button>
        )}
        {estado !== "parado" && (
          <button type="button" className="ouvir-edicao-botao" onClick={parar}>⏹ Parar</button>
        )}
        {generos.feminina && generos.masculina ? (
          <label className="ouvir-edicao-opcao">
            Voz
            <select value={generoVoz || "feminina"} onChange={(e) => trocarVoz(e.target.value)} aria-label="Voz da leitura">
              <option value="feminina">Feminina</option>
              <option value="masculina">Masculina</option>
            </select>
          </label>
        ) : null}
        <label className="ouvir-edicao-opcao">
          Velocidade
          <select value={velocidade} onChange={(e) => trocarVelocidade(e.target.value)} aria-label="Velocidade da leitura">
            <option value={0.9}>Devagar</option>
            <option value={1}>Normal</option>
            <option value={1.15}>Rápida</option>
            <option value={1.3}>Mais rápida</option>
          </select>
        </label>
      </div>
      {progresso && estado !== "parado" && (
        <p className="ouvir-edicao-aviso" aria-live="polite">
          {estado === "pausado" ? "Pausado na" : "Lendo a"} parte {progresso.atual} de {progresso.total}.
        </p>
      )}
      <p className="ouvir-edicao-aviso">
        A voz é a do seu aparelho. Dá para ouvir no café, no carro ou na caminhada; deixe esta página aberta enquanto ouve.
      </p>
    </div>
  );
}
