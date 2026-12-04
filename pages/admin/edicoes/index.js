import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import AdminLayout from "../../../components/AdminLayout";
import { requireAdmin } from "../../../lib/supabase/requireAdmin";
import { createAdminClient } from "../../../lib/supabase/adminClient";
import { adminFetch } from "../../../lib/adminFetch";

export async function getServerSideProps(context) {
  const auth = await requireAdmin(context);
  if (auth.redirect) return auth;
  const { data } = await createAdminClient().from("editions").select("id, number, subject, edition_date, status, published, scheduled_at, sent_at").order("number", { ascending: false }).limit(300);
  return { props: { adminUser: auth.props.adminUser, editions: data || [] } };
}

const ST = { draft: ["Rascunho", ""], scheduled: ["Agendada", "blue"], sending: ["Enviando…", "warn"], sent: ["Enviada", "ok"], failed: ["Falhou", "bad"] };
const fmt = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function Edicoes({ adminUser, editions }) {
  const router = useRouter();
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState("");

  async function acao(id, action, confirmar) {
    if (confirmar && !window.confirm(confirmar)) return;
    setBusy(id); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/edition-action", { id, action });
    setBusy("");
    if (!ok) return setMsg(json.error || "Não foi possível.");
    if (json.renumbered) setMsg(`Pronto. ${json.renumbered} edição(ões) seguinte(s) foram renumeradas para fechar o buraco.`);
    router.replace(router.asPath);
  }

  return (
    <AdminLayout title="Edições" adminUser={adminUser} actions={<Link className="admin-btn" href="/admin/edicoes/nova">+ Nova edição</Link>}>
      {msg && <div className={`admin-alert ${msg.startsWith("Pronto") ? "ok" : "error"}`}>{msg}</div>}
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Nº</th><th>Título</th><th>Data</th><th>E-mail</th><th>No site</th><th>Ações</th></tr></thead>
        <tbody>
          {editions.map((e) => { const [t, c] = ST[e.status] || [e.status, ""]; return (
            <tr key={e.id}>
              <td className="strong">{e.number}</td>
              <td><Link href={`/admin/edicoes/${e.id}`}>{e.subject}</Link></td>
              <td>{new Date(e.edition_date + "T12:00:00").toLocaleDateString("pt-BR")}</td>
              <td><span className={`adm-badge ${c}`}>{t}</span>{e.status === "scheduled" && <div style={{ fontSize: ".78rem" }}>{fmt(e.scheduled_at)}</div>}{e.status === "sent" && <div style={{ fontSize: ".78rem" }}>{fmt(e.sent_at)}</div>}</td>
              <td>{e.published ? <span className="adm-badge ok">Publicada</span> : <span className="adm-badge">Oculta</span>}</td>
              <td><div className="adm-actions">
                <Link className="admin-btn secondary sm" href={`/admin/edicoes/${e.id}`}>Editar</Link>
                {e.published && <a className="admin-btn secondary sm" href={`/edicoes/${e.number}`} target="_blank" rel="noreferrer">Ver no site</a>}
                {e.published ? <button className="admin-btn secondary sm" disabled={busy === e.id} onClick={() => acao(e.id, "unpublish", "Tirar esta edição do site? O link do e-mail deixa de funcionar.")}>Tirar do site</button>
                  : <button className="admin-btn secondary sm" disabled={busy === e.id} onClick={() => acao(e.id, "publish")}>Publicar no site</button>}
                {e.status === "scheduled" && <button className="admin-btn secondary sm" disabled={busy === e.id} onClick={() => acao(e.id, "unschedule")}>Cancelar agendamento</button>}
                {e.status !== "sent" && e.status !== "sending" && <button className="admin-btn danger sm" disabled={busy === e.id} onClick={() => acao(e.id, "delete", `Apagar a edição ${e.number}? Não dá para desfazer.`)}>Apagar</button>}
              </div></td>
            </tr>); })}
          {editions.length === 0 && <tr><td colSpan={6}>Nenhuma edição ainda. Rode o seed.sql ou crie a primeira.</td></tr>}
        </tbody>
      </table></div>
    </AdminLayout>
  );
}
