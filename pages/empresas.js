import { useEffect, useMemo, useState } from "react";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { EMPRESAS } from "../lib/empresas";
import { site as S } from "../lib/site";

// Uma história pode ser de duas cidades ("São Paulo e Campina Grande"): entra no filtro das duas.
const cidadesDe = (e) => String(e.cidade || "").split(/\s+e\s+/).map((c) => c.trim()).filter(Boolean);
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Empresas() {
  const [cidade, setCidade] = useState("");
  const [busca, setBusca] = useState("");
  const cidades = useMemo(() => {
    const contagem = new Map();
    EMPRESAS.forEach((e) => cidadesDe(e).forEach((c) => contagem.set(c, (contagem.get(c) || 0) + 1)));
    return [...contagem.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
      .map(([nome, n]) => ({ nome, n }));
  }, []);
  const termo = semAcento(busca.trim());
  const visiveis = EMPRESAS.filter((e) =>
    (!cidade || cidadesDe(e).includes(cidade)) &&
    (!termo || semAcento(`${e.empresa || ""} ${e.titulo || ""} ${e.cidade || ""}`).includes(termo))
  );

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
    <SiteLayout title="Empresas que enxergam" description="Histórias escolhidas uma por vez. Cada fato com fonte pública. Quem está aqui, viu antes." current="empresas" path="/empresas">
      <div className="wrap">
        <div className="pagehead esq">
          <h1 tabIndex={-1}>Empresas que enxergam.</h1>
          <p className="muted">Histórias escolhidas uma por vez.</p>
          <p className="muted">Cada fato com fonte pública. Sem propaganda, sem número inventado.</p>
          <p><strong>Quem está aqui, viu antes.</strong></p>
        </div>
        <section className="about texto empresa-regra" aria-label="Regra das histórias de empresas">
          <h2>A regra, sem letra miúda</h2>
          <p><strong>História pública, com fonte:</strong> fato público e conferido pode ser publicado com esse selo. Sem foto, logo ou marcação da empresa sem autorização.</p>
          <p><strong>Versão contada pela empresa:</strong> frase própria, foto, marcação ou destaque só entram depois que a empresa aprovar a prévia.</p>
          <p><strong>Correção e retirada:</strong> fato errado a gente corrige com fonte. Se a empresa pedir a retirada da história pública, retiramos no mesmo dia do pedido confirmado.</p>
          <p>Marca não compra opinião, capa nem silêncio. <a href="/trabalhe-com-a-gente#marca">Trabalhe com a gente</a>.</p>
        </section>
        <section className="empresa-topo" aria-label="Procurar e indicar empresas">
          <label className="empresa-busca-rotulo" htmlFor="busca-empresa">Procure sua empresa</label>
          <div className="empresa-busca-linha">
            <input id="busca-empresa" className="empresa-busca" type="search" value={busca} onChange={(ev) => setBusca(ev.target.value)} placeholder="Digite o nome da empresa" autoComplete="off" />
            {busca && <button type="button" className="empresa-limpar" onClick={() => setBusca("")}>Limpar</button>}
          </div>
          <p className="empresa-indicar">
            <a className="empresa-whats" href={`https://wa.me/?text=${encodeURIComponent("Conhece uma empresa que viu o próprio ponto cego e cresceu pensando diferente? Manda esta prateleira para o dono ou para a equipe: https://www.ptcego.com.br/empresas")}`} target="_blank" rel="noopener noreferrer">Conhece uma empresa assim? Manda esta prateleira no WhatsApp</a>
          </p>
        </section>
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
          {busca.trim()
            ? `${visiveis.length} ${visiveis.length === 1 ? "história encontrada" : "histórias encontradas"} para “${busca.trim()}”.`
            : cidade
              ? `${visiveis.length} ${visiveis.length === 1 ? "história" : "histórias"} de ${cidade}.`
              : `${EMPRESAS.length} histórias. Uma por vez.`}
        </p>
        {visiveis.length === 0 && (
          <div className="about texto empresa-vazia" role="status">
            <h2>Nenhuma história com esse nome.</h2>
            <p>Confira a escrita ou limpe a busca para ver a prateleira inteira.</p>
            <p><button type="button" className="empresa-limpar" onClick={() => { setBusca(""); escolher(""); }}>Ver todas as empresas</button></p>
          </div>
        )}
        {visiveis.map((e) => (
          <article key={e.id} id={e.id} className="about texto empresa-historia empresa-prateleira" aria-label={e.titulo} style={{scrollMarginTop:"110px"}}>
            <p className="muted empresa-selo">{e.selo} · {e.cidade}</p>
            <h2><a href={`/empresas/${e.id}`}>{e.titulo}</a></h2>
            {e.paragrafos.slice(0, 2).map((p, i) => <p key={i}>{p}</p>)}
            <p><a className="empresa-ler" href={`/empresas/${e.id}`}>Ler a história inteira →</a></p>
            <p className="muted">Fonte: <a href={e.fonte.url} target="_blank" rel="noopener noreferrer">{e.fonte.nome}</a></p>
          </article>
        ))}
        <div className="about texto">
          <h2>Conhece uma empresa assim?</h2>
          <p>História pública, com fonte, pode entrar com selo próprio. Já a versão contada pela empresa, com nome em destaque, foto ou marcação, só sai com autorização e prévia aprovada.</p>
          <p>Conte pelo e-mail <a href={`mailto:${S.emailContato}?subject=${encodeURIComponent("Minha empresa viu o ponto cego")}&body=${encodeURIComponent("Empresa:\nCidade:\nDono ou dona:\nO que a empresa não estava enxergando:\nA cena em que percebeu:\nO que mudou:\nFoto: mando em anexo, se autorizar\nAutorizo a edição a revisar e me mostrar antes de publicar: sim/não")}`}>{S.emailContato}</a> ou veja as portas em <a href="/trabalhe-com-a-gente">Trabalhe com a gente</a>.</p>
        </div>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
