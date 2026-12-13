import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { EMPRESAS } from "../lib/empresas";
import { site as S } from "../lib/site";

export default function Empresas() {
  return (
    <SiteLayout title="Empresa que viu o ponto cego" description="Histórias reais de empresas que se superaram ao enxergar o próprio ponto cego, com fonte pública em cada fato." current="empresas" path="/empresas">
      <div className="wrap">
        <div className="pagehead esq">
          <h1 tabIndex={-1}>Empresa que viu o ponto cego</h1>
          <p className="muted">Histórias reais de empresas que viraram o jogo quando enxergaram o que não estavam vendo. Cada fato confirmado em fonte pública, com o link ao lado. Sem propaganda, sem número inventado.</p>
        </div>
        {EMPRESAS.map((e) => (
          <article key={e.id} className="about texto" aria-label={e.titulo}>
            <p className="muted">{e.selo} · {e.cidade}</p>
            <h2>{e.titulo}</h2>
            {e.paragrafos.map((p, i) => <p key={i}>{p}</p>)}
            <p className="muted">Fonte: <a href={e.fonte.url} target="_blank" rel="noopener noreferrer">{e.fonte.nome}</a></p>
          </article>
        ))}
        <div className="about texto">
          <h2>Conhece uma empresa assim?</h2>
          <p>A gente traz em destaque quem fez e ainda faz, com nome, cidade e foto, sempre com autorização. Nada sai sem a empresa ver antes e aprovar. Indique pelo e-mail <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>.</p>
        </div>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
