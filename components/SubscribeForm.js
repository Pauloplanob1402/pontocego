import { useState } from 'react';
import { BRAND } from '../lib/brand';

// Formulário de assinatura (gratuito). Envia para /api/subscribe.
export default function SubscribeForm({ id = 'assine', final = false }) {
  const [email, setEmail] = useState('');
  const [nome, setNome] = useState('');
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
        body: JSON.stringify({ email, nome, pc_isca: hp }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.erro === 'nome_invalido' ? 'Escreva seu nome, só com letras.' : 'Não foi possível concluir agora.');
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
        <p className="lead">A próxima edição chega na sua caixa de entrada, de manhã. Se não encontrar, olhe a aba Promoções ou o spam e responda a um e-mail nosso para nos marcar como confiável.</p>
      </section>
    );
  }

  return (
    <section id={id} className={`subbox${final ? ' final' : ''}`}>
      <span className="pb-label">Newsletter diária</span>
      <h2>Receba o Ponto Cego todo dia, de manhã.</h2>
      <p className="lead">Cinco seções, 5 a 6 minutos de leitura, de graça.</p>
      <form className="subform" onSubmit={onSubmit}>
        <input type="text" name="nome" placeholder="Seu nome" required autoComplete="given-name" value={nome} onChange={(e) => setNome(e.target.value)} aria-label="Seu nome" />
        <input type="email" name="email" required placeholder="seu@email.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Seu e-mail" />
        <input className="hp" tabIndex={-1} autoComplete="off" readOnly data-lpignore="true" data-1p-ignore="true" data-bwignore="true" name="pc_isca" value={hp} onChange={(e) => setHp(e.target.value)} aria-hidden="true" />
        <button className="btn" type="submit" disabled={state === 'loading'}>{state === 'loading' ? 'Enviando…' : 'Quero receber'}</button>
        {state === 'error' && <p className="err" role="alert">{msg}</p>}
      </form>
      <ul className="promise">
        <li>Uma edição por dia, na sua caixa de entrada.</li>
        <li>Sem spam. Cancele quando quiser, em um clique.</li>
      </ul>
      <p className="dom">{BRAND.dominio}</p>
    </section>
  );
}
