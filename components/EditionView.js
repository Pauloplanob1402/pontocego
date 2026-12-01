import Link from "next/link";
import { site as S, temas } from "../lib/site";
import { useSite } from "./SiteLayout";
import SubscribeBox from "./SubscribeBox";

const dt = (iso, o) => new Date(String(iso).slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", o);
export const longDate = (iso) => dt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const shortDate = (iso) => dt(iso, { day: "numeric", month: "short" }).replace(".", "");
export const temaNome = (id) => (temas.find((t) => t.id === id) || {}).nome || id;

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || S.url).replace(/\/$/, "");

export default function EditionView({ e }) {
  const { copy } = useSite();
  const permalink = `${appUrl()}/edicoes/${e.id}`;
  const quote = (t) => `“${t}” — ${S.nome} · ${S.dominio}`;
  const wa = (t) => window.open("https://wa.me/?text=" + encodeURIComponent(`“${t}” — ${S.nome} · ${permalink}`), "_blank", "noopener");
  const a = e.angulo, f = e.foraDeSerie, p = e.pausa, i = p.indicacao;

  return (
    <>
      <div className="edhead">
        <span><b>Edição nº {e.id}</b></span><span>{longDate(e.date)}</span><span>{e.readMin} min de leitura</span>
        {e.piloto && <span className="pilot">Edição piloto · conteúdo ilustrativo</span>}
      </div>

      <section className="espelho" aria-label="Espelho do Dia">
        <span className="kicker">Espelho do Dia</span>
        <p>{e.espelho.texto}</p>
        <p className="sub">{e.espelho.sub}</p>
      </section>

      <div className="cols">
        <div>
          <article className="story" data-ed={e.id}>
            <span className="kicker">O Ângulo Morto · {a.tag}</span>
            <h1 tabIndex={-1}>{a.titulo}</h1>
            <p className="dek">{a.dek}</p>
            <div className="byline">Por {a.autor} · {e.readMin} min</div>
            <div className="body">
              {a.corpo.filter((b) => String(b.x || "").trim()).map((b, n) => b.t === "h" ? <h3 key={n}>{b.x}</h3>
                : b.t === "quote" ? (
                  <blockquote className="pull" key={n}>
                    <p>“{b.x}”</p>
                    <div className="acts">
                      <button className="link" onClick={() => copy(quote(b.x), "Trecho copiado.")}>Copiar trecho</button>
                      <button className="link" onClick={() => wa(b.x)}>Enviar no WhatsApp</button>
                    </div>
                  </blockquote>
                ) : <p key={n}>{b.x}</p>)}
            </div>
            <div className="key">
              <span className="pb-label">A ideia-chave</span>
              <p className="q">{a.ideiaChave}</p>
              <div className="acts">
                <button className="ghost" onClick={() => copy(quote(a.ideiaChave), "Trecho copiado.")}>Copiar a ideia</button>
                <button className="ghost" onClick={() => wa(a.ideiaChave)}>Enviar no WhatsApp</button>
                <button className="link" onClick={() => copy(permalink, "Link copiado.")}>Copiar link da edição</button>
              </div>
              <p className="dom">Ponto Cego · {S.dominio}</p>
            </div>
            <div className="take"><span className="kicker">Para levar hoje</span><p>{a.paraLevar}</p></div>
            {a.fontes.filter(Boolean).length > 0 && (
              <details className="src"><summary>Fontes e contexto</summary><ul>{a.fontes.filter(Boolean).map((x, n) => <li key={n}>{x}</li>)}</ul></details>
            )}
          </article>
          <SubscribeBox variant="inline" />
        </div>
        <aside>
          <section className="radar" aria-label="No Radar">
            <span className="kicker">No Radar</span>
            <h2>Três notas, três pontos cegos</h2>
            {e.radar.map((r, n) => (
              <div className="note" key={n}>
                <span className="tag">{r.tag}</span><h3>{r.titulo}</h3><p>{r.texto}</p>
                <p className="pb"><span className="pb-label">Ponto cego</span><br />{r.pontoCego}</p>
              </div>
            ))}
          </section>
        </aside>
      </div>

      <section className="fora" aria-label="Fora de Série">
        <div className="wrap"><div className="grid">
          <div><div className="big">{f.numero}</div><p className="biglabel">{f.legenda}</p></div>
          <div><span className="kicker">Fora de Série</span><h2>{f.titulo}</h2><p>{f.texto}</p><p className="talk">{f.conversa}</p>{f.fonte && <p className="fonte">Fonte: {f.fonte}</p>}</div>
        </div></div>
      </section>

      <div className="wrap">
        <section className="pausa" aria-label="A Pausa">
          <span className="kicker">A Pausa</span>
          <h2>Respire antes de fechar</h2>
          <p>{p.texto}</p>
          <div className="rec"><span className="kicker">{i.tipo}</span><h3>{i.titulo}</h3><span className="muted">{i.autor}</span><p>{i.porque}</p></div>
          <div className="reply">
            <p>{p.pergunta}</p>
            <a className="ghost" style={{ textDecoration: "none", display: "inline-block" }} href={`mailto:${S.emailResposta}?subject=${encodeURIComponent("Re: Ponto Cego nº " + e.id)}`}>Responder esta edição</a>
          </div>
        </section>
        <SubscribeBox variant="final" />
      </div>
    </>
  );
}

export function EditionCard({ e }) {
  const tags = (e.tags || []).slice(0, 2);
  return (
    <Link className="card" href={`/edicoes/${e.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div className="meta">
        {tags.map((t) => <span className="tag" key={t}>{temaNome(t)}</span>)}
        <span>nº {e.id} · {shortDate(e.date)} · {e.readMin} min</span>
      </div>
      <h3>{e.title}</h3>
      <p className="pb"><span className="pb-label">O ponto cego</span><br />{e.pontoCego}</p>
      <span className="link">Ler a edição</span>
    </Link>
  );
}
