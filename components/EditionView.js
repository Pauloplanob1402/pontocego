import Link from "next/link";
import { site as S, temas } from "../lib/site";
import { useSite } from "./SiteLayout";
import SubscribeBox from "./SubscribeBox";
import ReaderGreeting from "./ReaderGreeting";
import ShareBar from "./ShareBar";
import OuvirEdicao from "./OuvirEdicao";
import { useFullEdition, GateCard, LockedTeasers } from "./EditionGate";
import { waUrl, quoteShareText } from "../lib/share";
import { sanitizeHtml, sourceToHtml } from "../lib/newsletter/html";
import { trackEvent } from "../lib/analytics";
import { categoriaPrincipal } from "../lib/categoria";
import { radarVisivel } from "../lib/newsletter/teaser";

const Fontes = ({ fontes }) => fontes.length > 0 ? (
  <section className="lt-src" aria-label="Fontes e referências">
    <h2>Fontes e referências</h2>
    <ul>{fontes.map((x, n) => <li key={n} dangerouslySetInnerHTML={{ __html: sourceToHtml(x) }} />)}</ul>
    <p className="lt-src-nota">Viu um erro? <a href={`mailto:${S.emailContato}`}>Peça uma correção</a> — corrigimos de forma visível, conforme nossos <Link href="/padroes-editoriais">padrões editoriais</Link> e registradas em <Link href="/correcoes">Correções</Link>.</p>
  </section>
) : null;

const dt = (iso, o) => new Date(String(iso).slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", o);
export const longDate = (iso) => dt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const shortDate = (iso) => dt(iso, { day: "numeric", month: "short" }).replace(".", "");
export const temaNome = (id) => (temas.find((t) => t.id === id) || {}).nome || id;

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || S.url).replace(/\/$/, "");

/** Fim da edição lida por inteiro. Assinante já está na lista: o convite é para indicar. Só quem lê sem ser assinante
 *  (muro desligado com LEITURA_LIVRE=1) vê o cadastro. */
function FimDaEdicao({ assinante }) {
  if (assinante) {
    return (
      <section className="lt-assina" aria-label="Indicar a um amigo">
        <span className="kicker">Gostou?</span>
        <h2>Mande para quem só vê a manchete</h2>
        <p className="muted">Quem você indicar lê o começo de graça e entra na lista se quiser.</p>
        <p className="acao"><Link className="btn" href="/indicar">Indicar um amigo</Link></p>
      </section>
    );
  }
  return (
    <section className="lt-assina" aria-label="Assinar">
      <span className="kicker">Newsletter</span>
      <h2>Receba 2 vezes por semana, de graça</h2>
      <SubscribeBox variant="hero" />
    </section>
  );
}

/** Resposta curta e aberta, antes do convite de cadastro: quem chega pelo Google lê a resposta da pergunta
 *  sem deixar e-mail (e o Google indexa a resposta, não só a pergunta). Usa só o campo pontoCego, que já é
 *  público no teaser — nunca o desfecho nem a ideia-chave. Sem pontoCego curto e diferente do dek, não aparece. */
function RespostaCurta({ e, dek }) {
  const bruto = String(e.pontoCego || "").trim();
  if (!bruto || bruto === String(dek || "").trim() || bruto === String(e.title || "").trim()) return null;
  // pontoCego pode ser um parágrafo: a resposta aberta são as primeiras frases, até ~200 caracteres.
  const frases = bruto.match(/[^.!?…]+(?:[.!?…]+["”')\]]*)(?:\s+|$)|[^.!?…]+$/g) || [bruto];
  let texto = "";
  for (const f of frases) { if (texto && (texto + f).trim().length > 200) break; texto += f; }
  texto = texto.trim();
  if (!texto || texto === String(dek || "").trim()) return null;
  return (
    <section className="resposta-curta" aria-label="A resposta curta">
      <h2>A resposta curta</h2>
      <p>{texto}</p>
      <p className="muted">A história inteira, com a fonte e o que ela muda na sua próxima decisão, continua abaixo.</p>
    </section>
  );
}

/** Fim da edição: quem ainda não quer deixar o e-mail acompanha pela Página do Facebook. */
function SeguirFacebook() {
  return (
    <section className="seguir-facebook" aria-label="Seguir no Facebook">
      <span className="kicker">Prefere acompanhar pelas redes?</span>
      <p>Siga o <a href="https://facebook.com/ptcego" target="_blank" rel="noopener">Ponto Cego no Facebook</a>: a pergunta de cada edição aparece lá, e você responde nos comentários.</p>
    </section>
  );
}

const Relacionadas = ({ related = [] }) => related.length > 0 ? (
  <section className="lt-related" aria-label="Mais nesta seção">
    <header><span className="kicker">Mais nesta seção</span></header>
    <ul className="lista">
      {related.map((r) => (
        <li key={r.id}>
          <Link href={`/edicoes/${r.id}`} onClick={() => trackEvent("clique_edicao", { origem: "edicao-relacionada", edicao: r.id })}>
            <span className="meta">{r.categoria ? r.categoria + " · " : ""}nº {r.id} · {shortDate(r.date)} · {r.readMin} min</span>
            <h3>{r.title}</h3>
            {r.pontoCego && <p className="lista-dek">{r.pontoCego}</p>}
          </Link>
        </li>
      ))}
    </ul>
  </section>
) : null;

export default function EditionView({ e: dado, prev = null, next = null, related = [] }) {
  // A página pública traz só o começo da edição (e.locked). Assinante: a edição completa chega por /api/leitura.
  const { edition: e, assinante } = useFullEdition(dado);
  if (e.format === "livre") return <LivreView e={e} prev={prev} next={next} assinante={assinante} related={related} />;
  return <LegacyView e={e} prev={prev} next={next} assinante={assinante} related={related} />;
}

function LivreView({ e, prev, next, assinante, related = [] }) {
  const { copy } = useSite();
  const permalink = `${appUrl()}/edicoes/${e.id}`;
  const wa = (t) => waUrl(quoteShareText({ text: t, permalink }));
  const fontes = (e.fontes || []).filter(Boolean);
  return (
    <article className="leitura lv" data-ed={e.id}>
      <ReaderGreeting min={e.readMin} />
      <div className="lt-meta">
        <b>Edição nº {e.id}</b><span>{longDate(e.date)}</span><span>{e.readMin} min de leitura</span>
        {e.piloto && <span className="pilot">Piloto · conteúdo ilustrativo</span>}
      </div>
      <OuvirEdicao numero={e.id} locked={Boolean(e.locked)} />
      <header className="lv-head">
        <span className="lv-tag">{e.tag || "Ponto Cego"}</span>
        <h1 tabIndex={-1}>{e.title}</h1>
        {e.dek && <p className="dek">{e.dek}</p>}
        <div className="lt-byline">Por <b>Equipe Ponto Cego</b> · {longDate(e.date)} · {e.readMin} min de leitura</div>
      </header>
      {e.pontoCego && (
        <aside className="lv-pc" aria-label="A descoberta">
          <span className="lv-pc-label">● A descoberta</span>
          <p>{e.pontoCego}</p>
        </aside>
      )}
      <div className={`lv-body${e.locked ? " is-cut" : ""}`} dangerouslySetInnerHTML={{ __html: sanitizeHtml(e.html) }} />
      {e.locked && <GateCard e={e} />}
      {e.ideia && (
        <aside className="lv-ideia" aria-label="A ideia que fica">
          <span className="lv-ideia-label">A ideia que fica</span>
          <p>{e.ideia}</p>
          <div className="lt-acts">
            <a className="lt-act" href={wa(e.ideia)} target="_blank" rel="noopener noreferrer">Mandar no WhatsApp</a>
            <button type="button" className="lt-act" onClick={() => copy(`${e.ideia} — ${S.nome} · ${permalink}`, "Trecho copiado.")}>Copiar</button>
            <button type="button" className="lt-act" onClick={() => copy(permalink, "Link copiado.")}>Copiar link</button>
          </div>
        </aside>
      )}
      <Fontes fontes={fontes} />
      <ShareBar title={e.title} pontoCego={e.pontoCego} pergunta={e.espelho?.texto || e.dek || e.title} permalink={permalink} min={e.readMin} />
      {!e.locked && <FimDaEdicao assinante={assinante} />}
      <SeguirFacebook />
      <nav className="lt-nav" aria-label="Outras edições">
        {prev && (<Link className="pv" href={`/edicoes/${prev.id}`} onClick={() => trackEvent("clique_edicao", { origem: "edicao-anterior", edicao: prev.id })}><span className="dir">← Edição anterior</span><span className="tt">{prev.title}</span><span className="dt">nº {prev.id} · {shortDate(prev.date)}</span></Link>)}
        {next && (<Link className="nx" href={`/edicoes/${next.id}`} onClick={() => trackEvent("clique_edicao", { origem: "edicao-proxima", edicao: next.id })}><span className="dir">Próxima edição →</span><span className="tt">{next.title}</span><span className="dt">nº {next.id} · {shortDate(next.date)}</span></Link>)}
      </nav>
      <Relacionadas related={related} />
      <Link className="mais lt-all" href="/arquivo">Ver todas as edições →</Link>
    </article>
  );
}

function LegacyView({ e, prev = null, next = null, assinante = false, related = [] }) {
  const { copy } = useSite();
  const permalink = `${appUrl()}/edicoes/${e.id}`;
  const quote = (t) => `“${t}” — ${S.nome} · ${S.dominio}`;
  const wa = (t) => waUrl(quoteShareText({ text: t, permalink }));
  const a = e.angulo, f = e.foraDeSerie, p = e.pausa, i = p.indicacao;
  const fontes = (a.fontes || []).filter(Boolean);

  return (
    <article className="leitura" data-ed={e.id}>
      <ReaderGreeting min={e.readMin} />
      <div className="lt-meta">
        <b>Edição nº {e.id}</b><span>{longDate(e.date)}</span><span>{e.readMin} min de leitura</span>
        {e.piloto && <span className="pilot">Piloto · conteúdo ilustrativo</span>}
      </div>
      <OuvirEdicao numero={e.id} locked={Boolean(e.locked)} />

      <section className="lt-espelho" aria-label="Espelho do Dia">
        <span className="kicker">Espelho do Dia</span>
        <p className="q">{e.espelho.texto}</p>
        {e.espelho.sub && <p className="sub">{e.espelho.sub}</p>}
      </section>

      {e.citacao?.frase && (
        <figure className="lt-cita" aria-label="Citação do dia">
          <span className="kicker">Citação do dia</span>
          <blockquote>“{e.citacao.frase}”</blockquote>
          <figcaption>{e.citacao.autor}</figcaption>
          {e.citacao.fonte && <p className="fonte">Fonte: <span dangerouslySetInnerHTML={{ __html: sourceToHtml(e.citacao.fonte) }} /></p>}
          <a className="lt-act" href={wa(`${e.citacao.frase} (${e.citacao.autor})`)} target="_blank" rel="noopener noreferrer">Mandar no WhatsApp</a>
        </figure>
      )}

      <section className="lt-story" aria-label="O Ponto Cego">
        <span className="kicker">O Ponto Cego · {categoriaPrincipal(e).nome || temaNome(categoriaPrincipal(e).id)}</span>
        <h1 tabIndex={-1}>{a.titulo}</h1>
        <p className="dek">{a.dek}</p>
        <div className="lt-byline">Por <b>Equipe Ponto Cego</b> · {longDate(e.date)} · {e.readMin} min de leitura</div>

        <div className={`lt-body${e.locked ? " is-cut" : ""}`}>
          {a.corpo.filter((b) => String(b.x || "").trim()).map((b, n) => b.t === "h" ? <h3 key={n}>{b.x}</h3>
            : b.t === "quote" ? (
              <blockquote className="lt-pull" key={n}>
                <p>“{b.x}”</p>
                <div className="lt-acts">
                  <button type="button" className="lt-act" onClick={() => copy(quote(b.x), "Trecho copiado.")}>Copiar trecho</button>
                  <a className="lt-act" href={wa(b.x)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                </div>
              </blockquote>
            ) : <p key={n}>{b.x}</p>)}
        </div>

        {e.locked && <RespostaCurta e={e} dek={a.dek} />}
        {e.locked && <GateCard e={e} />}

        {!e.locked && (f.numero || f.titulo) && <div className="lt-fora lt-desfecho">
          <span className="kicker">O desfecho do Ponto Cego</span>
          <div className="stat"><span className="big">{f.numero}</span><span className="biglabel">{f.legenda}</span></div>
          <h2>{f.titulo}</h2>
          <p>{f.texto}</p>
          {f.conversa && <p className="talk">{f.conversa}</p>}
          {f.fonte && <p className="fonte">Fonte: <span dangerouslySetInnerHTML={{ __html: sourceToHtml(f.fonte) }} /></p>}
        </div>}

        {!e.locked && <aside className="lt-key" aria-label="A ideia-chave">
          <span className="pb-label">A ideia-chave</span>
          <p className="q">{a.ideiaChave}</p>
          <div className="lt-acts">
            <button type="button" className="lt-act" onClick={() => copy(quote(a.ideiaChave), "Trecho copiado.")}>Copiar ideia</button>
            <a className="lt-act" href={wa(a.ideiaChave)} target="_blank" rel="noopener noreferrer" aria-label="Enviar a ideia-chave no WhatsApp">WhatsApp</a>
            <button type="button" className="lt-act" onClick={() => copy(permalink, "Link copiado.")}>Copiar link</button>
          </div>
        </aside>}

        {!e.locked && <div className="lt-take"><span className="kicker">Para aplicar agora</span><p>{a.paraLevar}</p></div>}
        <Fontes fontes={fontes} />
      </section>

      {e.locked && <LockedTeasers e={e} />}

      {!e.locked && !radarVisivel(e) && <p className="muted">O Radar desta edição era do dia e saiu do arquivo; a história e as fontes ficam.</p>}

      {!e.locked && (e.radar || []).some((r) => r.titulo) && <section className="lt-sec lt-radar" aria-label="No Radar">
        <header><span className="kicker">No Radar</span></header>
        <h2>O que está em alta no Brasil e no mundo</h2>
        {e.radar.map((r, n) => (
          <div className="lt-note" key={n}>
            {r.tag && <span className="tag">{r.tag}</span>}
            <h3>{r.titulo}</h3>
            <p>{r.texto}</p>
            {r.pontoCego && <p className="pb"><span className="pb-label">Ponto cego</span>{r.pontoCego}</p>}
            {(r.fontes || []).length > 0 && <p className="lt-note-src">Fontes: {r.fontes.map((x, k) => <span key={k}>{k > 0 && " · "}<span dangerouslySetInnerHTML={{ __html: sourceToHtml(x, "") }} /></span>)}</p>}
          </div>
        ))}
      </section>}

      {!e.locked && <section className="lt-sec lt-pausa" aria-label="A Pausa">
        <header><span className="kicker">A Pausa</span></header>
        <h2>Respire antes de fechar</h2>
        <p className="lead">{p.texto}</p>
        <div className="lt-rec">
          <span className="kicker">{i.tipo}</span>
          <h3>{i.titulo}</h3>
          {i.autor && <span className="muted">{i.autor}</span>}
          <p>{i.porque}</p>
        </div>
        <div className="lt-reply">
          <p>{p.pergunta}</p>
          <a className="ghost" href={`mailto:${S.emailResposta}?subject=${encodeURIComponent("Re: Ponto Cego nº " + e.id)}`}>Responder esta edição</a>
        </div>
      </section>}

      <ShareBar title={e.title || a.titulo} pontoCego={e.pontoCego} pergunta={e.espelho?.texto || a.dek || e.title || a.titulo} permalink={permalink} min={e.readMin} />
      {!e.locked && <FimDaEdicao assinante={assinante} />}
      <SeguirFacebook />

      <nav className="lt-nav" aria-label="Outras edições">
        {prev && (
          <Link className="pv" href={`/edicoes/${prev.id}`} onClick={() => trackEvent("clique_edicao", { origem: "edicao-anterior", edicao: prev.id })}>
            <span className="dir">← Edição anterior</span>
            <span className="tt">{prev.title}</span>
            <span className="dt">nº {prev.id} · {shortDate(prev.date)}</span>
          </Link>
        )}
        {next && (
          <Link className="nx" href={`/edicoes/${next.id}`} onClick={() => trackEvent("clique_edicao", { origem: "edicao-proxima", edicao: next.id })}>
            <span className="dir">Próxima edição →</span>
            <span className="tt">{next.title}</span>
            <span className="dt">nº {next.id} · {shortDate(next.date)}</span>
          </Link>
        )}
      </nav>
      <Relacionadas related={related} />
      <Link className="mais lt-all" href="/arquivo">Ver todas as edições →</Link>
    </article>
  );
}

export function EditionCard({ e }) {
  const tags = (e.tags || []).slice(0, 1); // uma categoria principal por edição
  return (
    <Link className="ed-card" href={`/edicoes/${e.id}`} onClick={() => trackEvent("clique_edicao", { origem: "arquivo", edicao: e.id })}>
      <span className="ed-meta">
        {tags.map((t) => <span className="ed-tema" key={t}>{e.categoria || temaNome(t)}</span>)}
        <span>nº {e.id} · {shortDate(e.date)} · {e.readMin} min</span>
      </span>
      <h2>{e.title}</h2>
      {e.pontoCego && <p>{e.pontoCego}</p>}
      <span className="ed-go" aria-hidden="true">Ler a edição →</span>
    </Link>
  );
}
