import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { createClient } from '../../lib/supabase/browserClient';

export async function getServerSideProps() {
  return { props: {} };
}

export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [state, setState] = useState('checking'); // checking | ready | invalid | done
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Valida o link do e-mail só aqui no navegador (um clique de verdade), para
  // que leitores automáticos de e-mail não "gastem" o link antes da pessoa.
  useEffect(() => {
    if (!router.isReady) return;
    const tokenHash = router.query.token_hash;
    if (!tokenHash) {
      setState('invalid');
      return;
    }
    supabase.auth
      .verifyOtp({ token_hash: String(tokenHash), type: 'recovery' })
      .then(({ error: verifyError }) => setState(verifyError ? 'invalid' : 'ready'));
  }, [router.isReady, router.query.token_hash, supabase]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres.');
    if (password !== confirm) return setError('As duas senhas não são iguais.');

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError('Não foi possível salvar a senha. Peça um novo link e tente de novo.');
      setLoading(false);
      return;
    }
    await supabase.auth.signOut();
    setState('done');
    setLoading(false);
  }

  return (
    <>
      <Head>
        <title>Nova senha — Admin Ponto Cego</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="login-box">
        <div className="brand" style={{ marginBottom: 24, fontFamily: 'var(--display)', textTransform: 'uppercase' }}>
          PONTO <span style={{ color: 'var(--red-dark)' }}>CEGO</span>
        </div>
        <h1 style={{ fontSize: '1.3rem', marginBottom: 20 }}>Criar nova senha</h1>

        {state === 'checking' && <p>Verificando o link…</p>}

        {state === 'invalid' && (
          <>
            <div className="admin-alert error">Este link não é mais válido (já foi usado ou expirou).</div>
            <p style={{ marginTop: 14, textAlign: 'center' }}>
              <a href="/admin/esqueci-senha" style={{ color: 'var(--red-dark)' }}>Pedir um novo link</a>
            </p>
          </>
        )}

        {state === 'ready' && (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="password">Nova senha</label>
              <input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="form-field">
              <label htmlFor="confirm">Repita a nova senha</label>
              <input id="confirm" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            {error && <div className="admin-alert error">{error}</div>}
            <button type="submit" className="admin-btn" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Salvando…' : 'Salvar nova senha'}
            </button>
          </form>
        )}

        {state === 'done' && (
          <>
            <div className="admin-alert">Senha criada com sucesso!</div>
            <p style={{ marginTop: 14, textAlign: 'center' }}>
              <a href="/admin/login" style={{ color: 'var(--red-dark)' }}>Entrar no painel</a>
            </p>
          </>
        )}
      </div>
    </>
  );
}
