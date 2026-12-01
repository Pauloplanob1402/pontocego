import { useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { createClient } from '../lib/supabase/browserClient';

const MENU = [
  { href: '/admin', label: 'Início' },
  { href: '/admin/assinantes', label: 'Assinantes' },
  { href: '/admin/newsletters', label: 'Newsletters' },
  { href: '/admin/envios', label: 'Envios' },
  { href: '/admin/administradores', label: 'Administradores' },
];

export default function AdminLayout({ title, adminUser, children }) {
  const router = useRouter();
  const mainRef = useRef(null);

  // No celular as tabelas viram "cartões" (CSS em globals.css). Para cada célula mostrar o
  // nome da coluna, copiamos o texto do cabeçalho para data-label. Roda de novo se a
  // tabela mudar (filtros, ações). Só aparência: sem JS a tabela rola na horizontal.
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return undefined;
    const rotular = () => {
      root.querySelectorAll('table.admin-table').forEach((table) => {
        const heads = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent.trim());
        table.querySelectorAll('tbody tr').forEach((tr) => {
          let i = 0;
          Array.from(tr.children).forEach((td) => {
            if (td.tagName !== 'TD') return;
            const nome = heads[i] || '';
            if (td.getAttribute('data-label') !== nome) td.setAttribute('data-label', nome);
            i += td.colSpan || 1;
          });
        });
      });
    };
    rotular();
    const mo = new MutationObserver(rotular);
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
  }

  return (
    <div className="admin-shell">
      <Head>
        <title>{title ? `${title} — Admin Ponto Cego` : 'Admin Ponto Cego'}</title>
        {/* Painel admin nunca deve aparecer no Google. */}
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <aside className="admin-sidebar">
        <div className="brand">
          PONTO <span style={{ color: 'var(--red-dark)' }}>CEGO</span>
        </div>
        <nav>
          {MENU.map((item) => (
            <Link key={item.href} href={item.href} className={router.pathname === item.href ? 'active' : ''}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-foot">
          <div className="admin-user">{adminUser?.nome || adminUser?.email}</div>
          <button className="admin-btn secondary" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </aside>

      <div className="admin-main" ref={mainRef}>
        <div className="admin-topbar">
          <h1 className="admin-title">{title}</h1>
        </div>
        {children}
      </div>
    </div>
  );
}
