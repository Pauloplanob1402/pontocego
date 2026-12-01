import { useState } from 'react';
import Head from 'next/head';

export async function getServerSideProps() {
  return { props: {} };
}

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error();
      setSent(true);
    } catch {
      setError('Não foi possível enviar agora. Tente novamente em instantes.');
    }
    setLoading(false);
  }

  return (
    <>
      <Head>
        <title>Esqueci minha senha — Admin Ponto Cego</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="login-box">
        <div className="brand" style={{ marginBottom: 24, fontFamily: 'var(--display)', textTransform: 'uppercase' }}>
          PONTO <span style={{ color: 'var(--red-dark)' }}>CEGO</span>
        </div>
        <h1 style={{ fontSize: '1.3rem', marginBottom: 20 }}>Esqueci minha senha</h1>
        {sent ? (
          <div className="admin-alert">
            Se esse e-mail for de um administrador, enviamos agora um link para criar a nova senha. Confira a caixa de
            entrada (e o spam).
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="email">E-mail</label>
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && <div className="admin-alert error">{error}</div>}
            <button type="submit" className="admin-btn" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Enviando…' : 'Enviar link para criar nova senha'}
            </button>
          </form>
        )}
        <p style={{ marginTop: 18, fontSize: '.9rem', textAlign: 'center' }}>
          <a href="/admin/login" style={{ color: 'var(--red-dark)' }}>Voltar ao login</a>
        </p>
      </div>
    </>
  );
}
