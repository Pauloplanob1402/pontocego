import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import { CAPA_ATUAL } from "../lib/personalidade";
import SubscribeBox from "../components/SubscribeBox";

export default function GenteQueFaz() {
  return (
    <SiteLayout title="Gente que faz história" description="Não é onde a pessoa começou. É a distância que ela percorreu. Quem viu o próprio ponto cego, construiu a si mesmo e abriu porta para outro andar também." current="gente-que-faz" path="/gente-que-faz">
      <div className="wrap">
        <div className="pagehead esq gente-topo">
          <p className="gente-kicker">PONTO CEGO · O RADAR PEGOU</p>
          <h1 tabIndex={-1}>Gente que faz história.</h1>
          <p className="muted">Não é onde a pessoa começou. É a distância que ela percorreu.</p>
          <p className="muted">Quem viu o próprio ponto cego, construiu a si mesmo e abriu porta para outro andar também.</p>
          <p><strong>Quem está aqui, foi visto fazendo.</strong></p>
        </div>

        <article className="about texto empresa-historia gente-capa" aria-label="Luciano Hang, Personalidade do Mês de dezembro de 2026, sinal detectado">
          <figure className="gente-capa-fig">
            <Link className="gente-capa-link" href="/personalidade-do-mes" aria-label="Abrir a capa Personalidade do Mês: Luciano Hang">
              <img src={CAPA_ATUAL.capa} alt={CAPA_ATUAL.capaAlt} width="1080" height="1350" />
            </Link>
            <figcaption className="gente-capa-credito">{CAPA_ATUAL.fotoCredito} Sem marcação.</figcaption>
          </figure>
          <div>
            <p className="muted empresa-selo">PERSONALIDADE DO MÊS · DEZEMBRO DE 2026</p>
            <p className="muted empresa-selo">{CAPA_ATUAL.selo}</p>
            <h2>Luciano Hang</h2>
            <p><strong>Quem é?</strong> O menino que aprendeu a ler aos 12 anos e construiu uma loja que o Brasil inteiro reconhece de longe.</p>
            <p><strong>O ponto cego.</strong> Por muitos anos, quem aparecia era a loja. O dono, não.</p>
            <p><strong>A virada.</strong> Em 2016, ele saiu dos bastidores e assumiu o próprio rosto na campanha “De quem é a Havan?”.</p>
            <p>O ponto cego, a virada e as palavras dele só entram aqui se ele confirmar. Nada inventado.</p>
            <p><Link className="empresa-ler" href="/personalidade-do-mes">Ler a capa e a história inteira →</Link></p>
          </div>
        </article>

        <article className="about texto empresa-historia" aria-label="Tiago Pavinatto, sinal detectado">
          <p className="muted empresa-selo">SINAL DETECTADO · 18/12/2026 · SEM FOTO, SÓ FONTE PÚBLICA</p>
          <h2>Tiago Pavinatto</h2>
          <p><strong>Quem é?</strong> Advogado, escritor e apresentador, doutor em Direito pela USP.</p>
          <p><strong>O sinal.</strong> Saiu de Itapira, no interior de São Paulo, e chegou à capital em 2003.</p>
          <p>Estudou Direito no Largo São Francisco, fez mestrado e doutorado na USP e construiu carreira entre academia, livros e mídia.</p>
          <p>O ponto cego, a virada e as palavras dele só entram aqui se ele confirmar. Nada inventado.</p>
          <p className="muted">Fonte pública: <a href="https://www.saopaulo.sp.leg.br/iah/fulltext/parecer/CONJ0924-2023.pdf" target="_blank" rel="noopener noreferrer">Câmara Municipal de São Paulo, Parecer Conjunto nº 924/2023</a></p>
        </article>

        <section className="about texto gente-sec" aria-label="Critério">
          <h2>Como o radar pega</h2>
          <p><strong>Viu.</strong> Enxergou um ponto cego em si.</p>
          <p><strong>Mudou.</strong> Tomou uma decisão concreta. Dá para apontar a decisão.</p>
          <p><strong>Acelerou.</strong> O movimento aparece em fonte pública, ou a pessoa conta e assume.</p>
          <p><strong>Abriu porta.</strong> Outra pessoa andou porque ela estava ali.</p>
          <p>Não é prêmio. Não se compra. Não se pede. Fama sozinha não entra.</p>
        </section>

        <section className="about texto gente-sec" aria-label="Perfis">
          <h2>Farol, Raiz ou Ponte</h2>
          <p><strong>Farol</strong> aparece e puxa gente. A prova é quem ele moveu.</p>
          <p><strong>Raiz</strong> constrói longe dos olhos. A prova é a obra e a continuidade.</p>
          <p><strong>Ponte</strong> faz o outro crescer. A prova é gente que andou porque ele abriu porta.</p>
          <p>O jeito muda. O valor, não.</p>
        </section>

        <section className="about texto gente-sec" aria-label="Estados">
          <h2>Sinal detectado. Depois, confirmado.</h2>
          <p><strong>Sinal detectado:</strong> história pública com fonte e sem marcação. Figura pública já amplamente fotografada pode entrar com foto real licenciada e crédito; pessoa comum, só com autorização.</p>
          <p><strong>Confirmado por ele ou por ela:</strong> a pessoa respondeu, autorizou nome e foto e aprovou a prévia.</p>
          <p>Se não quiser participar, sai ou fica só o que é público. Confiança manda.</p>
        </section>

        <section className="about texto gente-sec" aria-label="Questionário">
          <h2>5 perguntas. Responde só 3.</h2>
          <p>Dez minutos, por e-mail ou áudio. Sem fricção.</p>
          <ol className="gente-perguntas">
            <li>Qual ponto cego você viu em você?</li>
            <li>De onde você saiu — e qual foi a parte mais difícil do caminho?</li>
            <li>O que você fez quando travou ou errou feio?</li>
            <li>Quem foi seu andaime — e para quem você é andaime hoje?</li>
            <li>Quem anda rápido que o nosso radar ainda não viu?</li>
          </ol>
          <p>Mais duas linhas: como você quer ser apresentado em uma linha? Podemos usar seu nome e uma foto que você mandar?</p>
        </section>

        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
