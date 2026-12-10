import Link from "next/link";
import SiteLayout from "../components/SiteLayout";
import SubscribeBox from "../components/SubscribeBox";
import { site as S } from "../lib/site";

export default function PadroesEditoriais() {
  return (
    <SiteLayout title="Padrões editoriais" description="Como o Ponto Cego escolhe histórias, cita fontes, separa fato de interpretação, corrige erros e usa inteligência artificial." current="sobre" path="/padroes-editoriais">
      <div className="wrap">
        <div className="pagehead esq">
          <span className="kicker">Padrões editoriais</span>
          <h1 tabIndex={-1}>Como trabalhamos</h1>
          <p className="muted">O Ponto Cego é uma newsletter gratuita, publicada 2 vezes por semana pela Equipe Ponto Cego. Cada edição conta uma história sobre a psicologia por trás da notícia, em cerca de 6 minutos de leitura. Estes são os padrões que seguimos — e pelos quais você pode nos cobrar.</p>
        </div>
        <div className="about texto">
          <h2>Como escolhemos as histórias</h2>
          <p>Procuramos o detalhe que a primeira leitura não mostra: o viés, o medo ou o desejo por trás de um fato, de uma decisão ou de um comportamento. Uma edição, uma ideia. Se a história não couber numa frase clara, ela ainda não está pronta.</p>
          <p>Variamos tema, fonte e mecanismo de uma edição para outra, para não repetir a mesma tese com roupa diferente. O Radar traz notícias do Brasil e do mundo; pelo menos uma nota conversa com a história do dia.</p>

          <h2>Fontes e verificação</h2>
          <p>Citamos as fontes de cada edição — estudo, livro, documento ou veículo — no bloco “Fontes e referências”, para você conferir por conta própria. Números vêm acompanhados da fonte que os produziu. Quando uma informação não pôde ser confirmada em fonte primária ou em veículo confiável, ela não entra como fato.</p>
          <p>Citações são atribuídas a quem as disse, com a fonte quando ela existe. Não inventamos falas, personagens, depoimentos nem números de leitores.</p>

          <h2>Fato e interpretação</h2>
          <p>Separamos o que aconteceu do que aquilo significa. O fato é relatado com fonte; a leitura psicológica é apresentada como interpretação da equipe, não como verdade fechada. Quando há explicações concorrentes relevantes, dizemos que há.</p>

          <h2>Correções</h2>
          <p>Erramos? Corrigimos de forma visível. A correção entra na própria edição, com nota dizendo o que estava errado, o que mudou e a data da correção — nunca apagamos o erro em silêncio. Erros que mudam o sentido da história são avisados também aos assinantes.</p>
          <p>O registro público fica na página de <Link href="/correcoes">Correções</Link>. Viu um erro, uma fonte errada ou uma atribuição incorreta? Escreva para <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>. Lemos tudo e respondemos.</p>

          <h2>Uso de inteligência artificial</h2>
          <p>Usamos ferramentas de inteligência artificial como apoio de trabalho: sugerir assuntos e livros, organizar rascunhos e revisar texto. A escolha da pauta, a conferência das fontes, a edição final e a decisão de publicar são da equipe, que responde pelo que sai. Nenhuma edição é publicada sem revisão humana, e citações e números só entram depois de conferidos na fonte.</p>

          <h2>Independência</h2>
          <p>Quem escreve não recebe para elogiar nem para atacar ninguém. Se um dia houver publicidade ou conteúdo patrocinado, ele será identificado como tal, separado do conteúdo editorial. Sugestões de pauta são bem-vindas pelo e-mail acima; a decisão de publicar é nossa.</p>

          <h2>Contato</h2>
          <p>Correções, dúvidas e sugestões: <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>. Conheça também a <Link href="/sobre">equipe e a proposta do Ponto Cego</Link>.</p>
        </div>
        <section className="home-sec estreita" aria-label="Assinar">
          <SubscribeBox variant="final" />
        </section>
      </div>
    </SiteLayout>
  );
}
