import SiteLayout from "../components/SiteLayout";
import { site as S } from "../lib/site";

export default function Termos() {
  return (
    <SiteLayout title="Termos de Uso" description="Termos de uso do site e da newsletter Ponto Cego." path="/termos-de-uso">
      <div className="wrap">
        <div className="pagehead"><span className="kicker">Legal</span><h1 tabIndex={-1}>Termos de Uso</h1><p className="muted">Última atualização: dezembro de 2026</p></div>
        <div className="about">
          <p>Ao se inscrever no Ponto Cego ou usar este site, você concorda com os termos abaixo.</p>
          <h2>O serviço</h2>
          <p>O Ponto Cego é uma newsletter diária, gratuita, enviada por e-mail e publicada neste site. O conteúdo tem caráter informativo e de opinião e não substitui orientação profissional (jurídica, médica, financeira ou psicológica).</p>
          <h2>Inscrição e cancelamento</h2>
          <p>Você se inscreve informando um e-mail que seja seu e confirmando pelo link que enviamos. Pode cancelar a qualquer momento pelo link no rodapé de cada edição.</p>
          <h2>Propriedade intelectual</h2>
          <p>Os textos e a identidade do Ponto Cego pertencem aos seus autores. Você pode compartilhar trechos curtos e o link das edições, citando a fonte. Reprodução integral depende de autorização.</p>
          <h2>Fontes e correções</h2>
          <p>Citamos as fontes e corrigimos erros de forma visível. Se encontrar um erro, escreva para <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>.</p>
          <h2>Limitação de responsabilidade</h2>
          <p>Fazemos o possível para manter o serviço no ar e o conteúdo correto, mas não garantimos funcionamento ininterrupto nem ausência de erros.</p>
          <h2>Mudanças</h2>
          <p>Podemos atualizar estes termos. A versão em vigor é sempre a publicada nesta página.</p>
        </div>
      </div>
    </SiteLayout>
  );
}
