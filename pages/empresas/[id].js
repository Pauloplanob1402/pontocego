import SiteLayout from "../../components/SiteLayout";
import SubscribeBox from "../../components/SubscribeBox";
import OuvirEdicao from "../../components/OuvirEdicao";
import { EMPRESAS } from "../../lib/empresas";

export async function getStaticPaths() {
  return { paths: EMPRESAS.map((e) => ({ params: { id: e.id } })), fallback: false };
}

export async function getStaticProps({ params }) {
  const empresa = EMPRESAS.find((e) => e.id === params.id) || null;
  if (!empresa) return { notFound: true };
  return { props: { empresa } };
}

export default function Empresa({ empresa: e }) {
  const url = "https://www.ptcego.com.br/empresas/" + e.id;
  return (
    <SiteLayout title={e.titulo} description={e.resumo || e.compartilhar || e.titulo} current="empresas" path={"/empresas/" + e.id}>
      <div className="wrap">
        <p><a href="/empresas">← Todas as empresas</a></p>
        <article id={e.id} className="about texto empresa-historia" aria-label={e.titulo} style={{scrollMarginTop:"110px"}}>
          <p className="muted empresa-selo">{e.selo} · {e.cidade}</p>
          <h1>{e.titulo}</h1>
          <OuvirEdicao />
          {e.paragrafos.map((p, i) => <p key={i}>{p}</p>)}
          {e.soEmpresa && (
            <aside className="empresa-so" aria-label="O que só a empresa pode contar">
              <p className="empresa-so-rotulo">O que só a empresa pode contar</p>
              <p>{e.soEmpresa}</p>
            </aside>
          )}
          {e.compartilhar && <p><strong>Para compartilhar:</strong> {e.compartilhar} <a href={`https://wa.me/?text=${encodeURIComponent(e.compartilhar + "\n\n" + url)}`} target="_blank" rel="noopener noreferrer">Mandar no WhatsApp</a></p>}
          <p className="muted">Fonte: <a href={e.fonte.url} target="_blank" rel="noopener noreferrer">{e.fonte.nome}</a></p>
          <aside className="empresa-caixa" aria-label={`É da ${e.empresa || e.titulo}?`}>
            <h2>É da {e.empresa || e.titulo}?</h2>
            <p>Esta história é pública, com fonte e selo. Sem foto, logo ou marcação sem autorização. Se você é da empresa, escolha um caminho:</p>
            <div className="empresa-caixa-botoes">
              <a href={`mailto:oi@ptcego.com.br?subject=${encodeURIComponent(`Quero autorizar foto e frase — ${e.empresa || e.titulo}`)}&body=${encodeURIComponent(`Olá, equipe Ponto Cego.\n\nSou da empresa ${e.empresa || e.titulo} e quero autorizar foto e frase para esta história:\n${url}\n\nNome:\nCargo:\nFrase da empresa:\nFoto: mando em anexo.\nAutorizo a edição a revisar e me mostrar a prévia antes de publicar: sim/não`)}`}>Quero autorizar foto e frase</a>
              <a href={`mailto:oi@ptcego.com.br?subject=${encodeURIComponent(`Quero corrigir um fato — ${e.empresa || e.titulo}`)}&body=${encodeURIComponent(`Olá, equipe Ponto Cego.\n\nSou da empresa ${e.empresa || e.titulo} e quero corrigir um fato desta história:\n${url}\n\nFato que está errado:\nComo é o certo:\nFonte que comprova:\nNome e cargo:`)}`}>Quero corrigir um fato</a>
              <a href={`mailto:oi@ptcego.com.br?subject=${encodeURIComponent(`Quero pedir a retirada — ${e.empresa || e.titulo}`)}&body=${encodeURIComponent(`Olá, equipe Ponto Cego.\n\nSou da empresa ${e.empresa || e.titulo} e quero pedir a retirada desta história:\n${url}\n\nNome:\nCargo:\nMotivo:`)}`}>Quero pedir a retirada</a>
            </div>
          </aside>
        </article>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
