// Editor por seções do Ponto Cego: transforma os campos preenchidos no painel em HTML de e-mail
// (tudo com estilo inline, em tabelas simples), no formato da edição 001.
// Usado no navegador (pré-visualização e salvar) e pode ser usado no servidor.

const C = { ink: '#141413', grey: '#57554E', navy: '#1E3A5F', terra: '#B84A27', paper2: '#F0ECE1', rule: '#DCD6C8' };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = 'Helvetica,Arial,sans-serif';

export const TEMAS = ['Política', 'Tecnologia', 'Comportamento', 'Cultura', 'Mundo', 'Negócios']; // temas da história; Radar é Brasil/Mundo (TEMAS_RADAR)

export function emptyEdition() {
  return {
    numero: '',
    espelho: { pergunta: '', contexto: '' },
    angulo: { tema: 'Comportamento', subtitulo: '', texto: '', ideiaChave: '', paraLevar: '', fontes: '' },
    radar: [
      { tema: 'Política', titulo: '', texto: '', pontoCego: '' },
      { tema: 'Tecnologia', titulo: '', texto: '', pontoCego: '' },
      { tema: 'Mundo', titulo: '', texto: '', pontoCego: '' },
    ],
    fora: { numero: '', legenda: '', titulo: '', texto: '', paraConversa: '', fonte: '' },
    pausa: { texto: '', livroTitulo: '', livroAutor: '', livroTexto: '', pergunta: '' },
  };
}

// Junta o que veio salvo com o modelo vazio (edições antigas, campos novos).
export function normalizeEdition(saved) {
  const base = emptyEdition();
  if (!saved || typeof saved !== 'object') return base;
  const radar = Array.isArray(saved.radar) && saved.radar.length ? saved.radar : base.radar;
  return {
    numero: saved.numero || '',
    espelho: { ...base.espelho, ...(saved.espelho || {}) },
    angulo: { ...base.angulo, ...(saved.angulo || {}) },
    radar: radar.map((r) => ({ tema: 'Política', titulo: '', texto: '', pontoCego: '', ...r })),
    fora: { ...base.fora, ...(saved.fora || {}) },
    pausa: { ...base.pausa, ...(saved.pausa || {}) },
  };
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
// Escapa e aceita **negrito** e _itálico_ simples.
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])_(.+?)_(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');
}
const has = (s) => String(s || '').trim().length > 0;

const label = (t) =>
  `<div style="font:700 11px ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${C.navy};margin-bottom:8px">${esc(t)}</div>`;
const divider = `<div style="border-top:1px solid ${C.rule};height:1px;line-height:1px;margin:28px 0">&nbsp;</div>`;

// Texto livre do Ponto Cego: linha em branco separa parágrafos; "## " vira subtítulo; "> " vira citação.
function bodyBlocks(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      if (b.startsWith('## ')) {
        return `<h3 style="font:700 21px/1.25 ${SERIF};margin:22px 0 8px;color:${C.ink}">${inline(b.slice(3))}</h3>`;
      }
      if (b.startsWith('> ')) {
        const q = b.split('\n').map((l) => l.replace(/^>\s?/, '')).join(' ');
        return `<p style="font:italic 22px/1.35 ${SERIF};margin:18px 0;padding-left:16px;border-left:4px solid ${C.navy};color:${C.ink}">${inline(q)}</p>`;
      }
      return `<p style="font:16px/1.7 ${SANS};margin:0 0 14px;color:${C.ink}">${inline(b).replace(/\n/g, '<br>')}</p>`;
    })
    .join('');
}

export function buildSectionsHtml(input) {
  const ed = normalizeEdition(input);
  const parts = [];

  // 1) Espelho do Dia
  if (has(ed.espelho.pergunta) || has(ed.espelho.contexto)) {
    parts.push(
      label('Espelho do Dia') +
        (has(ed.espelho.pergunta)
          ? `<p style="font:24px/1.3 ${SERIF};margin:0 0 12px;text-align:center">${inline(ed.espelho.pergunta)}</p>`
          : '') +
        (has(ed.espelho.contexto)
          ? `<p style="font:15px/1.6 ${SANS};margin:0;color:${C.grey};text-align:center">${inline(ed.espelho.contexto)}</p>`
          : '')
    );
  }

  // 2) O Ponto Cego
  const a = ed.angulo;
  if (has(a.subtitulo) || has(a.texto)) {
    let h = label(`O Ponto Cego${has(a.tema) ? ' · ' + a.tema : ''}`);
    if (has(a.subtitulo)) h += `<p style="font:18px/1.5 ${SANS};color:${C.grey};margin:0 0 20px">${inline(a.subtitulo)}</p>`;
    h += bodyBlocks(a.texto);
    if (has(a.ideiaChave)) {
      h += `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0"><tr><td style="background:${C.paper2};border-left:5px solid ${C.terra};padding:20px 22px"><div style="font:700 11px ${SANS};letter-spacing:.12em;text-transform:uppercase;color:${C.terra}">A ideia-chave</div><p style="font:22px/1.3 ${SERIF};margin:8px 0 0">${inline(a.ideiaChave)}</p></td></tr></table>`;
    }
    if (has(a.paraLevar)) {
      h += `<p style="font:15px/1.6 ${SANS};margin:0"><b style="color:${C.navy}">Para aplicar agora.</b> ${inline(a.paraLevar)}</p>`;
    }
    if (has(a.fontes)) {
      h += `<p style="font:12px/1.6 ${SANS};color:${C.grey};margin:16px 0 0">Fontes: ${inline(a.fontes)}</p>`;
    }
    parts.push(h);
  }

  // 3) No Radar
  const radar = ed.radar.filter((r) => has(r.titulo) || has(r.texto));
  if (radar.length) {
    parts.push(
      label('No Radar') +
        radar
          .map(
            (r) =>
              `<div style="padding:14px 0;border-top:1px solid ${C.rule}">` +
              (has(r.tema) ? `<div style="font:700 10px ${SANS};letter-spacing:.12em;text-transform:uppercase;color:${C.navy}">${esc(r.tema)}</div>` : '') +
              (has(r.titulo) ? `<h3 style="font:700 18px/1.25 ${SERIF};margin:6px 0">${inline(r.titulo)}</h3>` : '') +
              (has(r.texto) ? `<p style="font:15px/1.6 ${SANS};margin:0 0 8px">${inline(r.texto)}</p>` : '') +
              (has(r.pontoCego)
                ? `<p style="font:14px/1.6 ${SANS};margin:0"><b style="color:${C.terra};font-size:11px;letter-spacing:.12em;text-transform:uppercase">Ponto cego</b><br>${inline(r.pontoCego)}</p>`
                : '') +
              `</div>`
          )
          .join('')
    );
  }

  // 4) Fora de Série
  const f = ed.fora;
  if (has(f.titulo) || has(f.texto)) {
    parts.push(
      label('Fora de Série') +
        (has(f.numero) ? `<div style="font:900 56px/1 ${SERIF};color:${C.navy}">${esc(f.numero)}</div>` : '') +
        (has(f.legenda) ? `<div style="font:13px ${SANS};color:${C.grey};margin:4px 0 14px">${esc(f.legenda)}</div>` : '') +
        (has(f.titulo) ? `<h2 style="font:700 24px/1.2 ${SERIF};margin:0 0 10px">${inline(f.titulo)}</h2>` : '') +
        (has(f.texto) ? `<p style="font:16px/1.7 ${SANS};margin:0 0 10px">${inline(f.texto)}</p>` : '') +
        (has(f.paraConversa) ? `<p style="font:600 15px/1.6 ${SANS};margin:0 0 8px">${inline(f.paraConversa)}</p>` : '') +
        (has(f.fonte) ? `<p style="font:12px ${SANS};color:${C.grey};margin:0">Fonte: ${inline(f.fonte)}</p>` : '')
    );
  }

  // 5) A Pausa
  const p = ed.pausa;
  if (has(p.texto) || has(p.livroTitulo) || has(p.pergunta)) {
    let h = label('A Pausa');
    if (has(p.texto)) h += `<p style="font:20px/1.45 ${SERIF};margin:0 0 18px">${inline(p.texto)}</p>`;
    if (has(p.livroTitulo)) {
      h += `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.paper2};border:1px solid ${C.rule};padding:16px 20px"><div style="font:700 11px ${SANS};letter-spacing:.12em;text-transform:uppercase;color:${C.navy}">Para ler</div><div style="font:700 20px ${SERIF};margin:6px 0 2px">${inline(p.livroTitulo)}</div>${
        has(p.livroAutor) ? `<div style="font:13px ${SANS};color:${C.grey}">${esc(p.livroAutor)}</div>` : ''
      }${has(p.livroTexto) ? `<p style="font:14px/1.6 ${SANS};margin:8px 0 0">${inline(p.livroTexto)}</p>` : ''}</td></tr></table>`;
    }
    if (has(p.pergunta)) {
      const subject = encodeURIComponent(`Re: Ponto Cego${has(ed.numero) ? ' nº ' + ed.numero : ''}`);
      h += `<p style="font:16px/1.6 ${SANS};margin:18px 0 14px">${inline(p.pergunta)}</p><a href="mailto:oi@ptcego.com.br?subject=${subject}" style="font:700 14px ${SANS};color:${C.navy}">Responder esta edição</a>`;
    }
    parts.push(h);
  }

  return parts.join(divider);
}

// Aviso do que falta antes de enviar (não bloqueia salvar rascunho).
export function missingForSend(meta, input) {
  const ed = normalizeEdition(input);
  const out = [];
  if (!has(meta.title)) out.push('título da edição');
  if (!has(meta.subject)) out.push('assunto do e-mail');
  if (!has(ed.espelho.pergunta)) out.push('pergunta do Espelho do Dia');
  if (!has(ed.angulo.subtitulo) && !has(ed.angulo.texto)) out.push('texto do Ponto Cego');
  if (ed.radar.filter((r) => has(r.titulo)).length === 0) out.push('ao menos uma nota do No Radar');
  if (!has(ed.fora.titulo)) out.push('Fora de Série');
  if (!has(ed.pausa.pergunta)) out.push('pergunta final da Pausa');
  return out;
}
