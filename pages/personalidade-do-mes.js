import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import OuvirEdicao from "../components/OuvirEdicao";
import { CAPAS, CAPA_ATUAL } from "../lib/personalidade";
import { shareUrl, waUrl } from "../lib/share";

export default function PersonalidadeDoMes() {
  const capa = CAPA_ATUAL;
  const url = "https://www.ptcego.com.br/personalidade-do-mes";
  const textoWhatsApp = `${capa.compartilhar}\n\nLuciano Hang é a Personalidade do Mês de dezembro de 2026 no Ponto Cego: ${shareUrl(url)}`;

  return (
    <SiteLayout
      title={`Personalidade do Mês: ${capa.nome}`}
      description={capa.resumo}
      current="personalidade-do-mes"
      path="/personalidade-do-mes"
      ogImage={{
        src: capa.capa,
        width: 1080,
        height: 1350,
        type: "image/jpeg",
        alt: capa.capaAlt,
      }}
    >
      <div className="wrap">
        <section className="personalidade-hero" aria-label={`Personalidade do Mês de ${capa.mes}: ${capa.nome}`}>
          <figure className="personalidade-capa">
            <img src={capa.capa} alt={capa.capaAlt} width="1080" height="1350" />
            <figcaption className="personalidade-credito">{capa.fotoCredito} Sem marcação.</figcaption>
          </figure>
          <div className="personalidade-intro">
            <p className="gente-kicker">PONTO CEGO · GENTE QUE FAZ HISTÓRIA</p>
            <h1 tabIndex={-1}>Personalidade do Mês</h1>
            <p className="personalidade-mes">{capa.mes}</p>
            <h2>{capa.nome}</h2>
            <p className="muted empresa-selo">{capa.selo}</p>
            <div className="personalidade-linhas">
              {capa.linhas.map((linha) => (
                <p key={linha.rotulo}>
                  <span>{linha.rotulo}</span>
                  <strong>{linha.texto}</strong>
                </p>
              ))}
            </div>
            <p className="personalidade-pergunta">{capa.pergunta}</p>
            <p>
              <a className="btn" href={waUrl(textoWhatsApp)} target="_blank" rel="noopener noreferrer">
                Mandar no WhatsApp
              </a>
            </p>
            <p className="muted">Manda para quem constrói em silêncio.</p>
          </div>
        </section>

        <article className="about texto empresa-historia personalidade-historia" aria-label={`História de ${capa.nome}`}>
          <p className="muted empresa-selo">PERFIL {capa.perfil.toUpperCase()} · SINAL DETECTADO</p>
          <h2>A distância percorrida</h2>
          <OuvirEdicao />
          {capa.paragrafos.map((paragrafo) => (
            <p key={paragrafo}>{paragrafo}</p>
          ))}
          <aside className="empresa-so" aria-label="O que só ele pode contar">
            <p className="empresa-so-rotulo">O que só ele pode contar</p>
            <p>Qual foi o ponto cego que você viu em você — e o que mudou depois que você apareceu?</p>
          </aside>
          <h2>Fontes públicas</h2>
          <ul>
            {capa.fontes.map((fonte) => (
              <li key={fonte.url}>
                <a href={fonte.url} target="_blank" rel="noopener noreferrer">{fonte.nome}</a>
              </li>
            ))}
          </ul>
          <p className="muted">{capa.fotoCredito} Sem marcação.</p>
        </article>

        <section className="about texto gente-sec" aria-label="Critério da Personalidade do Mês e do Ano">
          <p className="gente-kicker">COMO FUNCIONA</p>
          <h2>Uma capa por mês. Uma história por ano.</h2>
          <p>Todo mês, uma pessoa vira capa do Ponto Cego.</p>
          <p>Em dezembro, as 12 capas do ciclo voltam como finalistas.</p>
          <p>Em janeiro, uma delas vira a <strong>Personalidade do Ano</strong>, com a história revisitada: o que mudou depois da capa do mês.</p>
          <p><strong>O critério é sempre o mesmo:</strong> viu o próprio ponto cego, mudou a rota, percorreu uma distância e abriu porta para outro andar também.</p>
          <p>Não é prêmio comprado. Não é votação de torcida. Fama sozinha não entra.</p>
          <p>Reconhecimento aqui é fato com fonte, sem bajulação e sem número inventado.</p>
        </section>

        <section className="about texto gente-sec" aria-label="Arquivo de capas">
          <p className="gente-kicker">ARQUIVO DE CAPAS</p>
          <h2>As capas, mês a mês</h2>
          <div className="personalidade-arquivo">
            {CAPAS.map((item) => (
              <article key={item.id} className="personalidade-arquivo-item">
                <figure className="personalidade-arquivo-fig"><img src={item.capa} alt={item.capaAlt} width="1080" height="1350" loading="lazy" /><figcaption className="personalidade-credito">{item.fotoCredito}</figcaption></figure>
                <div>
                  <p className="muted empresa-selo">{item.mes.toUpperCase()}</p>
                  <h3>{item.nome}</h3>
                  <p>{item.resumo}</p>
                </div>
              </article>
            ))}
          </div>
          <p>Esta é a primeira capa, de dezembro de 2026.</p>
          <p>As próximas entram aqui mês a mês, na ordem em que forem publicadas. Nada de capa futura inventada.</p>
          <p>
            Veja também as outras histórias em <Link href="/gente-que-faz">Gente que faz história</Link>.
          </p>
        </section>

        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
