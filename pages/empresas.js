import { useEffect, useMemo, useState } from "react";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import OuvirEdicao from "../components/OuvirEdicao";
import { EMPRESAS } from "../lib/empresas";
import { site as S } from "../lib/site";

// Uma história pode ser de duas cidades ("São Paulo e Campina Grande"): entra no filtro das duas.
const cidadesDe = (e) => String(e.cidade || "").split(/\s+e\s+/).map((c) => c.trim()).filter(Boolean);

export default function Empresas() {
  const [cidade, setCidade] = useState("");
  const cidades = useMemo(() => {
    const contagem = new Map();
    EMPRESAS.forEach((e) => cidadesDe(e).forEach((c) => contagem.set(c, (contagem.get(c) || 0) + 1)));
    return [...contagem.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
      .map(([nome, n]) => ({ nome, n }));
  }, []);
  const visiveis = cidade ? EMPRESAS.filter((e) => cidadesDe(e).includes(cidade)) : EMPRESAS;

  // Link direto do filtro: /empresas?cidade=Sapiranga abre já filtrado (quem chega pela história local).
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("cidade");
    if (c && cidades.some((x) => x.nome === c)) setCidade(c);
  }, [cidades]);

  const escolher = (c) => {
    setCidade(c);
    const url = c ? `/empresas?cidade=${encodeURIComponent(c)}` : "/empresas";
    window.history.replaceState(null, "", url);
  };

  return (
    <SiteLayout title="Empresa que viu o ponto cego" description="Histórias reais de empresas que se superaram ao enxergar o próprio ponto cego, com fonte pública em cada fato." current="empresas" path="/empresas">
      <div className="wrap">
        <div className="pagehead esq">
          <h1 tabIndex={-1}>Empresa que viu o ponto cego</h1>
          <p className="muted">Histórias reais de empresas que viraram o jogo quando enxergaram o que não estavam vendo. Cada fato confirmado em fonte pública, com o link ao lado. Sem propaganda, sem número inventado.</p>
        </div>
        <div className="filtro filtro-cidade" role="group" aria-label="Filtrar histórias por cidade">
          <div className="filtro-in">
            <button type="button" className="chip" aria-pressed={!cidade} onClick={() => escolher("")}>Todas as cidades</button>
            {cidades.map(({ nome, n }) => (
              <button key={nome} type="button" className="chip" aria-pressed={cidade === nome} onClick={() => escolher(cidade === nome ? "" : nome)}>
                {nome}{n > 1 ? ` (${n})` : ""}
              </button>
            ))}
          </div>
        </div>
        <p className="muted filtro-contagem" role="status" aria-live="polite">
          {cidade
            ? `${visiveis.length} ${visiveis.length === 1 ? "história" : "histórias"} de ${cidade}.`
            : `${EMPRESAS.length} histórias na prateleira.`}
        </p>
        {visiveis.map((e) => (
          <article key={e.id} id={e.id} className="about texto empresa-historia empresa-prateleira" aria-label={e.titulo} style={{scrollMarginTop:"110px"}}>
            <p className="muted empresa-selo">{e.selo} · {e.cidade}</p>
            <h2><a href={`/empresas/${e.id}`}>{e.titulo}</a></h2>
            <OuvirEdicao />
            {e.paragrafos.map((p, i) => <p key={i}>{p}</p>)}
            {e.compartilhar && <p><strong>Para compartilhar:</strong> {e.compartilhar} <a href={`https://wa.me/?text=${encodeURIComponent(e.compartilhar + "\n\n" + "https://www.ptcego.com.br/empresas/" + e.id)}`} target="_blank" rel="noopener noreferrer">Mandar no WhatsApp</a></p>}
            <p className="muted">Fonte: <a href={e.fonte.url} target="_blank" rel="noopener noreferrer">{e.fonte.nome}</a></p>
          </article>
        ))}
        <div className="about texto">
          <h2>Conhece uma empresa assim?</h2>
          <p>A gente traz em destaque quem fez e ainda faz, com nome, cidade e foto, sempre com autorização. Nada sai sem a empresa ver antes e aprovar. Conte pelo e-mail <a href={`mailto:${S.emailContato}?subject=${encodeURIComponent("Minha empresa viu o ponto cego")}&body=${encodeURIComponent("Empresa:\nCidade:\nDono ou dona:\nO que a empresa não estava enxergando:\nA cena em que percebeu:\nO que mudou:\nFoto: mando em anexo, se autorizar\nAutorizo a edição a revisar e me mostrar antes de publicar: sim/não")}`}>{S.emailContato}</a>. Sem autorização e aprovação prévia, a história não sai.</p>
        </div>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
