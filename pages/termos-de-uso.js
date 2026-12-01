import SiteLayout from '../components/SiteLayout';

export default function TermosDeUso() {
  return (
    <SiteLayout title="Termos de Uso — Ponto Cego" description="Termos de uso da newsletter Ponto Cego.">
      <section className="tight">
        <div className="wrap">
          <span className="eyebrow">Termos de Uso</span>
          <h1>Termos de Uso</h1>
          <p className="lede">
            Estes termos regulam o uso do site e da newsletter Ponto Cego. Ao se cadastrar, você concorda com as condições abaixo.
          </p>
          <div style={{ lineHeight: 1.7 }}>
            <h3>1. O serviço</h3>
            <p>
              O Ponto Cego é uma newsletter gratuita enviada por e-mail, com textos sobre o detalhe psicológico por trás de
              notícias, comportamento, política, tecnologia e cultura.
            </p>
            <h3>2. Cadastro e cancelamento</h3>
            <p>
              Você se cadastra informando seu e-mail e pode cancelar a qualquer momento pelo link “Cancelar inscrição”
              presente no rodapé de todas as edições.
            </p>
            <h3>3. Conteúdo</h3>
            <p>
              O conteúdo tem caráter informativo e reflete a leitura do autor. Não constitui aconselhamento jurídico,
              financeiro, médico ou psicológico.
            </p>
            <h3>4. Alterações</h3>
            <p>Estes termos podem ser atualizados. A versão em vigor é sempre a publicada nesta página.</p>
            <h3>5. Contato</h3>
            <p>
              Dúvidas: <a href="mailto:oi@ptcego.com.br">oi@ptcego.com.br</a>.
            </p>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
