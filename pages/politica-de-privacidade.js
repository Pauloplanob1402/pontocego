import SiteLayout from '../components/SiteLayout';

export default function PoliticaDePrivacidade() {
  return (
    <SiteLayout title="Política de Privacidade — Ponto Cego" description="Como o Ponto Cego trata os dados dos seus leitores.">
      <section className="tight">
        <div className="wrap">
          <span className="eyebrow">Privacidade</span>
          <h1>Política de Privacidade</h1>
          <p className="lede">Aqui está, em linguagem simples, o que fazemos com o seu e-mail (Lei nº 13.709/2018, a LGPD).</p>
          <div style={{ lineHeight: 1.7 }}>
            <h3>1. Que dados coletamos</h3>
            <p>O seu e-mail (e o nome, se você informar). Também registramos se a mensagem foi enviada e se houve erro de entrega.</p>
            <h3>2. Para que usamos</h3>
            <p>Apenas para enviar as edições do Ponto Cego e, se você responder, conversar com você. Não vendemos nem alugamos a lista.</p>
            <h3>3. Com quem compartilhamos</h3>
            <p>
              Com os serviços que fazem o site e o envio funcionarem: o Brevo (envio de e-mails), o Supabase (banco de dados) e a
              Vercel (hospedagem). Eles tratam os dados só para nos prestar o serviço.
            </p>
            <h3>4. Seus direitos</h3>
            <p>
              Você pode pedir acesso, correção ou exclusão dos seus dados e cancelar a inscrição quando quiser, pelo link no rodapé
              de cada e-mail ou escrevendo para <a href="mailto:oi@ptcego.com.br">oi@ptcego.com.br</a>.
            </p>
            <h3>5. Por quanto tempo guardamos</h3>
            <p>Enquanto você for leitor. Ao cancelar, o e-mail sai da lista de envio.</p>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
