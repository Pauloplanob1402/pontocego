import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { site as S } from "../lib/site";

// Registro público de correções. Ao corrigir uma edição, acrescente aqui uma entrada
// com data, edição, o que estava errado e o que mudou — e a nota na própria edição.
const CORRECOES = [];

export default function Correcoes() {
  return (
    <SiteLayout title="Correções" description="Registro público de correções do Ponto Cego: o que foi corrigido, em qual edição e quando." current="sobre" path="/correcoes">
      <div className="wrap">
        <div className="pagehead esq">
          <span className="kicker">Correções</span>
          <h1 tabIndex={-1}>Registro de correções</h1>
          <p className="muted">Quando erramos, corrigimos de forma visível: nota na própria edição, dizendo o que estava errado, o que mudou e a data — nunca apagamos o erro em silêncio. Esta página reúne esse registro.</p>
        </div>
        <div className="about texto">
          {CORRECOES.length === 0 ? (
            <p><b>Nenhuma correção publicada até aqui.</b> Se uma edição precisar ser corrigida, a correção aparece nesta página e na própria edição.</p>
          ) : (
            <ul className="send">
              {CORRECOES.map((c, n) => (
                <li key={n}><b>{c.data} · Edição nº {c.edicao}.</b> {c.texto}</li>
              ))}
            </ul>
          )}
          <h2>Viu um erro?</h2>
          <p>Erro de fato, fonte errada ou atribuição incorreta: escreva para <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>, dizendo a edição e o trecho. Lemos tudo, conferimos na fonte e respondemos. A política completa está nos <Link href="/padroes-editoriais">padrões editoriais</Link>.</p>
        </div>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
