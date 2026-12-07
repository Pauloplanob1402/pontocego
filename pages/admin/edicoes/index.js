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

const fmt = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "");

/**
 * Uma única "situação" por edição, em português simples. Junta duas perguntas:
 *   - Está no site? (published)   - Já saiu por e-mail? (status)
 */
function situacao(e) {
  const site = !!e.published;
  const quando = fmt(e.sent_at);
  const agenda = fmt(e.scheduled_at);
  if (e.status === "sending") return { rotulo: "Enviando…", cls: "warn", dica: "O e-mail está saindo agora." };
  if (site) {
    if (e.status === "sent") return { rotulo: "No ar", cls: "ok", dica: `Visível no site. E-mail enviado em ${quando}.` };
    if (e.status === "scheduled") return { rotulo: "No ar · e-mail agendado", cls: "blue", dica: `Visível no site. E-mail agendado para ${agenda}.` };
    if (e.status === "failed") return { rotulo: "No ar · envio falhou", cls: "bad", dica: "Visível no site, mas o e-mail não saiu. Abra a edição e reenvie." };
    return { rotulo: "No ar · e-mail não enviado", cls: "warn", dica: "Qualquer visitante já lê no site, mas o e-mail ainda não foi enviado." };
  }
  if (e.status === "sent") return { rotulo: "Fora do ar", cls: "", dica: `Enviada por e-mail em ${quando}, mas não aparece no site. O link do e-mail não abre.` };
  if (e.status === "scheduled") return { rotulo: "Rascunho · e-mail agendado", cls: "blue", dica: `Só você vê. E-mail agendado para ${agenda}, mas a página do site só abre se publicar.` };
  if (e.status === "failed") return { rotulo: "Rascunho · envio falhou", cls: "bad", dica: "Só você vê. O envio falhou. Abra a edição e reenvie." };
  return { rotulo: "Rascunho", cls: "", dica: "Só você vê. Não está no site e o e-mail não foi enviado." };
}

const FILTROS = [
  ["todas", "Todas", () => true],
  ["no-ar", "No ar", (e) => e.published],
  ["rascunhos", "Rascunhos", (e) => !e.published && e.status !== "sent"],
  ["fora", "Fora do ar", (e) => !e.published && e.status === "sent"],
];

export default function Edicoes({ adminUser, editions }) {
  const router = useRouter();
  const [msg, setMsg] = useState(null); // { ok, t }
  const [busy, setBusy] = useState("");
  const [filtro, setFiltro] = useState("todas");

  async function acao(id, action, confirmar) {
    if (confirmar && !window.confirm(confirmar)) return;
    setBusy(id); setMsg(null);
    const { ok, json } = await adminFetch("/api/admin/edition-action", { id, action });
    setBusy("");
    if (!ok) return setMsg({ ok: false, t: json.error || "Não foi possível." });
    if (action === "delete") {
      const r = json.renumbered || 0;
      setMsg({ ok: true, t: `Edição ${json.deletedNumber} apagada.` + (r ? ` ${r === 1 ? "A edição seguinte desceu" : `As ${r} edições seguintes desceram`} um número, sem buracos.` : "") });
    }
    router.replace(router.asPath);
  }

  function apagar(e) {
    const aviso = `Apagar a edição ${e.number} "${e.subject}"?`;
    const jaSaiu = e.status === "sent" || e.published;
    if (!jaSaiu) return acao(e.id, "delete", `${aviso}\n\nNão dá para desfazer. As edições seguintes descem um número.`);
    const txt = window.prompt(
      `${aviso}\n\n` +
      (e.status === "sent" ? "Ela JÁ FOI ENVIADA por e-mail: o link dela nos e-mails deixa de funcionar e os votos dela somem.\n" : "") +
      (e.published ? "Ela está NO AR: sai do site.\n" : "") +
      "As edições seguintes descem um número (nos e-mails antigos delas, o link passa a abrir outra edição).\n\n" +
      "Não dá para desfazer. Para confirmar, digite APAGAR:"
    );
    if (txt === null) return;
    if (String(txt).trim().toUpperCase() !== "APAGAR") return setMsg({ ok: false, t: "Nada foi apagado: a palavra APAGAR não foi digitada." });
    return acao(e.id, "delete");
  }

  const lista = editions.filter(FILTROS.find((f) => f[0] === filtro)[2]);
  const conta = (fn) => editions.filter(fn).length;

  return (
    <AdminLayout title="Edições" adminUser={adminUser} actions={<Link className="admin-btn" href="/admin/edicoes/nova">+ Nova edição</Link>}>
      {msg && <div className={`admin-alert ${msg.ok ? "ok" : "error"}`}>{msg.t}</div>}

      <div className="adm-actions" style={{ marginBottom: 12 }} role="tablist" aria-label="Filtrar edições">
        {FILTROS.map(([k, nome, fn]) => (
          <button key={k} type="button" role="tab" aria-selected={filtro === k} className={`admin-btn sm ${filtro === k ? "" : "secondary"}`} onClick={() => setFiltro(k)}>
            {nome} ({conta(fn)})
          </button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: ".85rem", margin: "0 0 12px" }}>
        <b>No ar</b> = qualquer pessoa lê no site. <b>Rascunho</b> = só você vê, não está no site. <b>Fora do ar</b> = já foi enviada, mas você tirou do site.
        O e-mail é outra coisa: aparece escrito em cada linha.
      </p>

      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Nº</th><th>Título</th><th>Data</th><th>Situação</th><th>Ações</th></tr></thead>
        <tbody>
          {lista.map((e) => { const s = situacao(e); const ocupado = busy === e.id; return (
            <tr key={e.id}>
              <td className="strong">{e.number}</td>
              <td><Link href={`/admin/edicoes/${e.id}`}>{e.subject}</Link></td>
              <td>{new Date(e.edition_date + "T12:00:00").toLocaleDateString("pt-BR")}</td>
              <td><span className={`adm-badge ${s.cls}`}>{s.rotulo}</span><div className="muted" style={{ fontSize: ".78rem", marginTop: 4, maxWidth: 260 }}>{s.dica}</div></td>
              <td><div className="adm-actions">
                <Link className="admin-btn secondary sm" href={`/admin/edicoes/${e.id}`}>Editar</Link>
                {e.published && <a className="admin-btn secondary sm" href={`/edicoes/${e.number}`} target="_blank" rel="noreferrer">Ver no site</a>}
                {e.published ? <button className="admin-btn secondary sm" disabled={ocupado} onClick={() => acao(e.id, "unpublish", "Tirar esta edição do site? O link do e-mail deixa de funcionar.")}>Tirar do site</button>
                  : <button className="admin-btn secondary sm" disabled={ocupado} onClick={() => acao(e.id, "publish")}>Publicar no site</button>}
                {e.status === "scheduled" && <button className="admin-btn secondary sm" disabled={ocupado} onClick={() => acao(e.id, "unschedule")}>Cancelar agendamento</button>}
                {e.status !== "sending" && <button className="admin-btn danger sm" disabled={ocupado} onClick={() => apagar(e)}>Apagar</button>}
              </div></td>
            </tr>); })}
          {lista.length === 0 && <tr><td colSpan={5}>{editions.length === 0 ? "Nenhuma edição ainda. Rode o seed.sql ou crie a primeira." : "Nenhuma edição neste filtro."}</td></tr>}
        </tbody>
      </table></div>
    </AdminLayout>
  );
}
