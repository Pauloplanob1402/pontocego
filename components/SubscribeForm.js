import { useState } from 'react';
import { BRAND } from '../lib/brand';

// Formulário de assinatura (gratuito). Envia para /api/subscribe.
export default function SubscribeForm({ id = 'assine', final = false }) {
  const [email, setEmail] = useState('');
  const [hp, setHp] = useState('');
  const [state, setState] = useState('idle'); // idle | loading | ok | error
  const [msg, setMsg] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setState('loading');
    setMsg('');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, pc_isca: hp }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Não foi possível concluir agora.');
      setState('ok');
    } catch (err) {
      setState('error');
      setMsg(err.message);
    }
  }

  if (state === 'ok') {
    return (
      <section id={id} className={`subbox ok${final ? ' final' : ''}`} aria-live="polite">
        <h2>Pronto. Você está na lista.</h2>
        <p className="lead">Você recebe o Ponto Cego 2 vezes por semana na sua caixa de entrada. Se não encontrar, olhe a aba Promoções ou o spam e responda a um e-mail nosso para nos marcar como confiável.</p>
      </section>
    );
  }

  return (
    <section id={id} className={`subbox${final ? ' final' : ''}`}>
      <span className="pb-label">Newsletter gratuita · 2 vezes por semana</span>
      <h2>Terça e sexta, 6 minutos. Você lê, responde a pergunta e vê o que quase ninguém viu.</h2>
      <p className="lead">Uma história de 6 minutos sobre o detalhe psicológico por trás da notícia. Grátis, direto no seu e-mail.</p>
      <form className="subform" onSubmit={onSubmit}>
        <input type="email" name="email" required placeholder="Seu e-mail" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Seu e-mail" />
        <input className="hp" tabIndex={-1} autoComplete="off" name="website" value={hp} onChange={(e) => setHp(e.target.value)} aria-hidden="true" />
        <button className="btn" type="submit" disabled={state === 'loading'}>{state === 'loading' ? 'Enviando…' : 'Quero receber grátis'}</button>
        {state === 'error' && <p className="err" role="alert">{msg}</p>}
      </form>
      <ul className="promise">
        <li>2 vezes por semana, direto no seu e-mail.</li>
        <li>Grátis. Um e-mail, confirma em 1 clique, sai quando quiser.</li>
      </ul>
      <p className="dom">{BRAND.dominio}</p>
    </section>
  );
}
