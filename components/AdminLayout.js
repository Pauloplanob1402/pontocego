import { useEffect, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { createClient } from "../lib/supabase/browserClient";
import AdminStyles from "./AdminStyles";

const MENU = [
  { href: "/admin", label: "Início" },
  { href: "/admin/assinantes", label: "Leitores" },
  { href: "/admin/edicoes", label: "Edições" },
  { href: "/admin/envios", label: "Envios" },
  { href: "/admin/indicacoes", label: "Indicações" },
  { href: "/admin/administradores", label: "Administradores" },
  { href: "/admin/diagnostico", label: "Diagnóstico e-mail" },
];

export default function AdminLayout({ title, adminUser, children, actions }) {
  const router = useRouter();
  const mainRef = useRef(null);

  // No celular as tabelas viram cartões: copiamos o texto do cabeçalho para data-label de cada célula.
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return undefined;
    const rotular = () => {
      root.querySelectorAll("table.admin-table").forEach((table) => {
        const heads = Array.from(table.querySelectorAll("thead th")).map((th) => th.textContent.trim());
        table.querySelectorAll("tbody tr").forEach((tr) => {
          let i = 0;
          Array.from(tr.children).forEach((td) => {
            if (td.tagName !== "TD") return;
            const nome = heads[i] || "";
            if (td.getAttribute("data-label") !== nome) td.setAttribute("data-label", nome);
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

  async function sair() {
    await createClient().auth.signOut();
    router.push("/admin/login");
  }

  const ativo = (href) => (href === "/admin" ? router.pathname === "/admin" : router.pathname.startsWith(href));

  return (
    <div className="admin-shell">
      <Head>
        <title>{title ? `${title} — Admin Ponto Cego` : "Admin Ponto Cego"}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <AdminStyles />
      <aside className="admin-sidebar">
        <div className="adm-brand"><img src="/logo.svg" alt="" width="26" height="26" style={{ borderRadius: 6, verticalAlign: "middle", marginRight: 8 }} />Ponto Cego<small>Painel</small></div>
        <nav>{MENU.map((m) => <Link key={m.href} href={m.href} className={ativo(m.href) ? "active" : ""}>{m.label}</Link>)}</nav>
        <div className="admin-sidebar-foot">
          <div className="admin-user">{adminUser?.nome || adminUser?.email}</div>
          <button className="admin-btn secondary sm" onClick={sair}>Sair</button>
        </div>
      </aside>
      <div className="admin-main" ref={mainRef}>
        <div className="admin-topbar"><h1 className="admin-title">{title}</h1>{actions}</div>
        {children}
      </div>
    </div>
  );
}
