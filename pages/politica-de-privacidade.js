import SiteLayout from '../components/SiteLayout';
import { BRAND } from '../lib/brand';

export default function PoliticaDePrivacidade() {
  return (
    <SiteLayout title={`Política de Privacidade — ${BRAND.nome}`} description="Como o Ponto Cego trata os dados dos seus leitores (LGPD)." path="/politica-de-privacidade">
      <div className="legal">
        <span className="kicker">LGPD</span>
        <h1>Política de Privacidade</h1>
        <h2>Quais dados coletamos</h2>
        <p>Seu e-mail e, se você quiser informar, seu nome. Guardamos também as mensagens que você nos envia ao responder uma edição.</p>
        <h2>Para que usamos</h2>
        <p>Para enviar a newsletter, personalizar a saudação e comunicar mudanças relevantes no serviço. Não vendemos nem cedemos seus dados para publicidade.</p>
        <h2>Mensagens que você nos envia</h2>
        <p>O {BRAND.nome} é feito com os nossos leitores. Ao responder uma edição, você concorda que sua mensagem pode ser lida e, se for o caso, citada em edições futuras, identificada apenas pelo primeiro nome. Escreva “não publicar” se preferir que fique só entre nós.</p>
        <h2>Com quem compartilhamos</h2>
        <p>Supabase (banco de dados), Brevo (envio de e-mail) e Vercel (hospedagem do site). Cada um recebe apenas o mínimo necessário para sua função.</p>
        <h2>Seus direitos</h2>
        <p>Você pode pedir acesso, correção ou exclusão dos seus dados, ou deixar de receber e-mails a qualquer momento, pelo link de descadastro em cada edição ou escrevendo para {BRAND.emailContato}.</p>
        <h2>Última atualização</h2>
        <p>1 de dezembro de 2026.</p>
        <h2>Contato</h2>
        <p><a href={`mailto:${BRAND.emailContato}`}>{BRAND.emailContato}</a></p>
      </div>
    </SiteLayout>
  );
}
