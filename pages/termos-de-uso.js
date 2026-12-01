import SiteLayout from '../components/SiteLayout';
import { BRAND } from '../lib/brand';

export default function TermosDeUso() {
  return (
    <SiteLayout title={`Termos de Uso — ${BRAND.nome}`} description="Termos de uso do site e da newsletter Ponto Cego." path="/termos-de-uso">
      <div className="legal">
        <span className="kicker">Termos</span>
        <h1>Termos de Uso</h1>
        <p>Estes Termos regulam o uso do site {BRAND.dominio} e da newsletter {BRAND.nome}. Ao assinar, você concorda com as condições abaixo.</p>
        <h2>1. O serviço</h2>
        <p>O {BRAND.nome} é uma newsletter gratuita, enviada por e-mail uma vez por dia, com textos de análise sobre política, tecnologia, comportamento, cultura e mundo.</p>
        <h2>2. Cadastro e cancelamento</h2>
        <p>Para assinar basta informar um e-mail. Você pode cancelar a qualquer momento pelo link de descadastro presente em todo e-mail, ou escrevendo para {BRAND.emailContato}.</p>
        <h2>3. Conteúdo</h2>
        <p>O conteúdo publicado reflete a análise dos autores e não constitui aconselhamento jurídico, financeiro, médico ou de qualquer natureza profissional. Os textos são protegidos por direitos autorais; para reproduzir, peça autorização.</p>
        <h2>4. Alterações</h2>
        <p>Estes termos podem ser atualizados. A versão em vigor é sempre a publicada nesta página.</p>
        <h2>5. Contato</h2>
        <p><a href={`mailto:${BRAND.emailContato}`}>{BRAND.emailContato}</a></p>
      </div>
    </SiteLayout>
  );
}
