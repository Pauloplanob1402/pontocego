// Editor por seções do Ponto Cego: Espelho do Dia, O Ponto Cego, No Radar, Fora de Série e A Pausa.
// Gera o HTML do e-mail (lib/newsletter/sections.js) e salva na mesma tabela `newsletters`,
// guardando também os campos em `content_json` para reabrir e editar depois.
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '../../../components/AdminLayout';
import { requireAdmin } from '../../../lib/supabase/requireAdmin';
import { createAdminClient } from '../../../lib/supabase/adminClient';
import { createClient } from '../../../lib/supabase/browserClient';
import { TEMAS, normalizeEdition, buildSectionsHtml, missingForSend } from '../../../lib/newsletter/sections';

export async function getServerSideProps(context) {
  const adminResult = await requireAdmin(context);
  if (adminResult.redirect) return adminResult;

  const admin = createAdminClient();
  const id = context.query.id || null;
  let newsletter = null;
  if (id) {
    const { data } = await admin.from('newsletters').select('*').eq('id', id).maybeSingle();
    newsletter = data || null;
  }
  // Se a coluna content_json ainda não existe (migration não rodada), avisamos na tela.
  const { error: colError } = await admin.from('newsletters').select('content_json').limit(1);

  return {
    props: {
      adminUser: adminResult.props.adminUser,
      newsletter: newsletter
        ? {
            id: newsletter.id,
            title: newsletter.title || '',
            subject: newsletter.subject || '',
            preheader: newsletter.preheader || '',
            status: newsletter.status,
            scheduled_at: newsletter.scheduled_at || null,
            content_json: newsletter.content_json || null,
          }
        : null,
      needsMigration: !!colError,
    },
  };
}

const inp = { width: '100%', padding: '10px 12px', border: '1px solid var(--line-soft)', background: '#fff', font: 'inherit', fontSize: '.95rem', boxSizing: 'border-box' };
const box = { border: '1px solid var(--line-soft)', background: 'var(--bg2)', padding: '20px 22px', marginBottom: 20 };

function Field({ label, hint, count, max, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontWeight: 600, fontSize: '.85rem', marginBottom: 6 }}>
        {label}
        {max ? (
          <span style={{ float: 'right', fontWeight: 400, color: count > max ? 'var(--red-dark)' : 'var(--dim)' }}>
            {count}/{max}
          </span>
        ) : null}
      </label>
      {children}
      {hint && <div className="field-hint">{hint}</div>}
    </div>
  );
}

async function authHeaders() {
  const { data } = await createClient().auth.getSession();
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${data?.session?.access_token || ''}` };
}
async function api(path, body) {
  const res = await fetch(path, { method: 'POST', headers: await authHeaders(), body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || (res.status === 413 ? 'O conteúdo ficou grande demais (fotos?).' : 'Erro ' + res.status));
  return json;
}

export default function SecoesPage({ adminUser, newsletter, needsMigration }) {
  const router = useRouter();
  const [id, setId] = useState(newsletter?.id || null);
  const [status, setStatus] = useState(newsletter?.status || 'draft');
  const [meta, setMeta] = useState({ title: newsletter?.title || '', subject: newsletter?.subject || '', preheader: newsletter?.preheader || '' });
  const [ed, setEd] = useState(() => normalizeEdition(newsletter?.content_json));
  const [testEmail, setTestEmail] = useState(adminUser?.email || '');
  const [scheduledAt, setScheduledAt] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const [dirty, setDirty] = useState(false);

  const locked = status === 'sent' || status === 'sending';
  const html = useMemo(() => buildSectionsHtml(ed), [ed]);

  useEffect(() => {
    if (scheduledAt) return;
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(8, 0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    setScheduledAt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  }, [scheduledAt]);

  useEffect(() => {
    const warn = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const setM = (k) => (e) => { setMeta((m) => ({ ...m, [k]: e.target.value })); setDirty(true); };
  const setSec = (sec, k) => (e) => { setEd((s) => ({ ...s, [sec]: { ...s[sec], [k]: e.target.value } })); setDirty(true); };
  const setRadar = (i, k) => (e) => {
    setEd((s) => ({ ...s, radar: s.radar.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)) }));
    setDirty(true);
  };
  const setNumero = (e) => { setEd((s) => ({ ...s, numero: e.target.value })); setDirty(true); };

  async function run(name, fn) {
    setBusy(name);
    setMsg(null);
    try {
      await fn();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
    setBusy('');
  }

  async function saveDraft() {
    if (!meta.title.trim() || !meta.subject.trim()) throw new Error('Preencha o título e o assunto do e-mail.');
    if (!html.trim()) throw new Error('Preencha ao menos uma seção.');
    const { newsletter: saved } = await api('/api/newsletter/save', {
      id,
      title: meta.title.trim(),
      subject: meta.subject.trim(),
      preheader: meta.preheader.trim(),
      content_html: html,
      content_json: ed,
    });
    setId(saved.id);
    setDirty(false);
    if (!id) router.replace(`/admin/newsletters/secoes?id=${saved.id}`, undefined, { shallow: true });
    return saved.id;
  }

  const onSave = () => run('save', async () => { await saveDraft(); setMsg({ type: 'success', text: 'Rascunho salvo.' }); });

  const onPreview = () =>
    run('preview', async () => {
      if (!html.trim()) throw new Error('Preencha ao menos uma seção para visualizar.');
      const r = await api('/api/newsletter/preview', { id, title: meta.title, preheader: meta.preheader, content_html: html });
      setPreviewHtml(r.html);
    });

  const onTest = () =>
    run('test', async () => {
      if (!testEmail.trim()) throw new Error('Informe o e-mail para o teste.');
      if (!meta.subject.trim()) throw new Error('Preencha o assunto do e-mail.');
      await api('/api/newsletter/send-test', { toEmail: testEmail.trim(), title: meta.title, subject: meta.subject, preheader: meta.preheader, content_html: html, id });
      setMsg({ type: 'success', text: `Teste enviado para ${testEmail.trim()}. Confira a caixa de entrada e o spam.` });
    });

  function checkReady() {
    const falta = missingForSend(meta, ed);
    if (falta.length && !window.confirm(`Ainda falta: ${falta.join(', ')}.\n\nContinuar mesmo assim?`)) return false;
    return true;
  }

  const onSchedule = () =>
    run('schedule', async () => {
      if (!checkReady()) return;
      const when = new Date(scheduledAt);
      if (!scheduledAt || Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) throw new Error('Escolha uma data e hora no futuro.');
      const nid = await saveDraft();
      await api('/api/newsletter/schedule', { id: nid, scheduledAt: when.toISOString() });
      setStatus('scheduled');
      setMsg({ type: 'success', text: `Agendada para ${when.toLocaleString('pt-BR')}. O envio sai no primeiro horário do cron depois dessa hora.` });
    });

  const onSendNow = () =>
    run('send', async () => {
      if (!checkReady()) return;
      if (!window.confirm('Enviar AGORA para todos os leitores ativos? Não dá para desfazer.')) return;
      const nid = await saveDraft();
      const r = await api('/api/newsletter/send', { id: nid });
      setStatus('sent');
      setMsg({ type: 'success', text: `Enviada para ${r.recipientCount} leitor(es).` });
    });

  return (
    <AdminLayout title={id ? 'Editar edição' : 'Nova edição'} adminUser={adminUser}>
      {needsMigration && (
        <div className="admin-alert error">
          Falta uma atualização no banco: rode o arquivo <b>supabase/migration_002_content_json.sql</b> no SQL Editor do Supabase e recarregue esta página.
        </div>
      )}
      {locked && <div className="admin-alert">Esta edição já foi enviada e não pode mais ser alterada. Para ver como ficou, abra a página pública da edição.</div>}
      {msg && <div className={`admin-alert ${msg.type}`}>{msg.text}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20, position: 'sticky', top: 0, background: 'var(--bg)', padding: '8px 0', zIndex: 5 }}>
        <button className="admin-btn" disabled={!!busy || locked || needsMigration} onClick={onSave}>{busy === 'save' ? 'Salvando…' : 'Salvar'}</button>
        <button className="admin-btn secondary" disabled={!!busy} onClick={onPreview}>👁 Visualizar</button>
        <span style={{ alignSelf: 'center', fontSize: '.8rem', color: 'var(--dim)' }}>{dirty ? 'ALTERAÇÕES NÃO SALVAS' : id ? 'TUDO SALVO' : ''}</span>
      </div>

      <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }}>
        <div style={box}>
          <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>Informações básicas</h2>
          <Field label="Número da edição" hint="Aparece no “Responder esta edição”. Ex.: 002">
            <input style={{ ...inp, maxWidth: 140 }} value={ed.numero} onChange={setNumero} placeholder="002" />
          </Field>
          <Field label="Título da edição *" hint="Aparece no topo do e-mail e na página pública.">
            <input style={inp} value={meta.title} onChange={setM('title')} placeholder="O risco que virou paisagem" />
          </Field>
          <Field label="Assunto do e-mail *" count={meta.subject.length} max={60}>
            <input style={inp} value={meta.subject} onChange={setM('subject')} />
          </Field>
          <Field label="Pré-header" count={meta.preheader.length} max={100} hint="A frase que aparece ao lado do assunto na caixa de entrada.">
            <input style={inp} value={meta.preheader} onChange={setM('preheader')} />
          </Field>
        </div>

        <div style={box}>
          <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>1 · Espelho do Dia</h2>
          <Field label="Pergunta" hint="Um gancho curto, em forma de pergunta.">
            <textarea style={inp} rows={2} value={ed.espelho.pergunta} onChange={setSec('espelho', 'pergunta')} />
          </Field>
          <Field label="Contexto (1 a 2 frases)">
            <textarea style={inp} rows={2} value={ed.espelho.contexto} onChange={setSec('espelho', 'contexto')} />
          </Field>
        </div>

        <div style={box}>
          <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>2 · O Ponto Cego</h2>
          <Field label="Tema">
            <select style={{ ...inp, maxWidth: 240 }} value={ed.angulo.tema} onChange={setSec('angulo', 'tema')}>
              {TEMAS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Subtítulo (a promessa da história)">
            <textarea style={inp} rows={2} value={ed.angulo.subtitulo} onChange={setSec('angulo', 'subtitulo')} />
          </Field>
          <Field label="Texto" hint={<>Linha em branco separa parágrafos. Comece a linha com <b>## </b> para um subtítulo e com <b>&gt; </b> para uma citação. Use <b>**negrito**</b> e <b>_itálico_</b>.</>}>
            <textarea style={{ ...inp, minHeight: 320 }} value={ed.angulo.texto} onChange={setSec('angulo', 'texto')} />
          </Field>
          <Field label="A ideia-chave (caixa de destaque)">
            <textarea style={inp} rows={2} value={ed.angulo.ideiaChave} onChange={setSec('angulo', 'ideiaChave')} />
          </Field>
          <Field label="Para aplicar agora (uma ação prática)">
            <textarea style={inp} rows={2} value={ed.angulo.paraLevar} onChange={setSec('angulo', 'paraLevar')} />
          </Field>
          <Field label="Fontes">
            <textarea style={inp} rows={2} value={ed.angulo.fontes} onChange={setSec('angulo', 'fontes')} />
          </Field>
        </div>

        <div style={box}>
          <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>3 · No Radar</h2>
          {ed.radar.map((r, i) => (
            <div key={i} style={{ borderTop: i ? '1px solid var(--line-soft)' : 0, paddingTop: i ? 14 : 0, marginTop: i ? 14 : 0 }}>
              <Field label={`Nota ${i + 1} · tema`}>
                <select style={{ ...inp, maxWidth: 240 }} value={r.tema} onChange={setRadar(i, 'tema')}>
                  {TEMAS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Título"><input style={inp} value={r.titulo} onChange={setRadar(i, 'titulo')} /></Field>
              <Field label="O fato (2 a 3 linhas)"><textarea style={inp} rows={3} value={r.texto} onChange={setRadar(i, 'texto')} /></Field>
              <Field label="Ponto cego (opcional; o Radar não precisa)"><textarea style={inp} rows={3} value={r.pontoCego} onChange={setRadar(i, 'pontoCego')} /></Field>
            </div>
          ))}
        </div>

        <div style={box}>
          <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>4 · Fora de Série</h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: '0 0 160px' }}>
              <Field label="Número em destaque"><input style={inp} value={ed.fora.numero} onChange={setSec('fora', 'numero')} placeholder="≈ 50%" /></Field>
            </div>
            <div style={{ flex: '1 1 240px' }}>
              <Field label="Legenda do número"><input style={inp} value={ed.fora.legenda} onChange={setSec('fora', 'legenda')} placeholder="não viram o gorila" /></Field>
            </div>
          </div>
          <Field label="Título"><input style={inp} value={ed.fora.titulo} onChange={setSec('fora', 'titulo')} /></Field>
          <Field label="Texto"><textarea style={inp} rows={5} value={ed.fora.texto} onChange={setSec('fora', 'texto')} /></Field>
          <Field label="Para a conversa de hoje (frase de fechamento)"><textarea style={inp} rows={2} value={ed.fora.paraConversa} onChange={setSec('fora', 'paraConversa')} /></Field>
          <Field label="Fonte"><input style={inp} value={ed.fora.fonte} onChange={setSec('fora', 'fonte')} /></Field>
        </div>

        <div style={box}>
          <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>5 · A Pausa</h2>
          <Field label="Fechamento humano"><textarea style={inp} rows={3} value={ed.pausa.texto} onChange={setSec('pausa', 'texto')} /></Field>
          <Field label="Para ler · título"><input style={inp} value={ed.pausa.livroTitulo} onChange={setSec('pausa', 'livroTitulo')} /></Field>
          <Field label="Para ler · autor e ano"><input style={inp} value={ed.pausa.livroAutor} onChange={setSec('pausa', 'livroAutor')} /></Field>
          <Field label="Para ler · por que vale"><textarea style={inp} rows={2} value={ed.pausa.livroTexto} onChange={setSec('pausa', 'livroTexto')} /></Field>
          <Field label="Pergunta para o leitor responder"><textarea style={inp} rows={2} value={ed.pausa.pergunta} onChange={setSec('pausa', 'pergunta')} /></Field>
        </div>
      </fieldset>

      <div style={box}>
        <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>Teste e envio</h2>
        <Field label="Enviar teste para" hint="Sempre mande um teste e confira no celular antes de agendar.">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input style={{ ...inp, flex: '1 1 260px', width: 'auto' }} value={testEmail} onChange={(e) => setTestEmail(e.target.value)} />
            <button className="admin-btn secondary" disabled={!!busy || needsMigration} onClick={onTest}>{busy === 'test' ? 'Enviando…' : 'Enviar teste'}</button>
          </div>
        </Field>
        {!locked && (
          <>
            <Field label="Agendar para">
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input type="datetime-local" style={{ ...inp, flex: '0 1 260px', width: 'auto' }} value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
                <button className="admin-btn" disabled={!!busy || needsMigration} onClick={onSchedule}>{busy === 'schedule' ? 'Agendando…' : 'Agendar'}</button>
              </div>
            </Field>
            <button className="admin-btn danger" disabled={!!busy || needsMigration} onClick={onSendNow}>{busy === 'send' ? 'Enviando…' : 'Enviar agora para todos'}</button>
          </>
        )}
        {status === 'scheduled' && <div className="field-hint" style={{ marginTop: 10 }}>Status: agendada. Para mudar a hora, escolha outra data e agende de novo.</div>}
      </div>

      {previewHtml && (
        <div style={{ marginBottom: 40 }}>
          <h2 className="admin-title" style={{ fontSize: '1.05rem' }}>Pré-visualização</h2>
          <iframe title="Pré-visualização do e-mail" srcDoc={previewHtml} style={{ width: '100%', height: '80vh', border: '1px solid var(--line-soft)', background: '#fff' }} />
        </div>
      )}
    </AdminLayout>
  );
}
