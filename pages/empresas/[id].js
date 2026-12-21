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
        </article>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
