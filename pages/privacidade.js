import SiteLayout from "../components/SiteLayout";
import { site as S } from "../lib/site";

export default function Privacidade() {
  return (
    <SiteLayout title="Política de Privacidade" description="Como o Ponto Cego trata os dados de quem se inscreve na newsletter." path="/privacidade">
      <div className="wrap">
        <div className="pagehead esq"><h1 tabIndex={-1}>Política de privacidade</h1><p className="muted">Atualizada em dezembro de 2026 · Lei Geral de Proteção de Dados (Lei 13.709/2018)</p></div>
        <div className="about texto">
          <h2>Quais dados coletamos</h2>
          <p>O e-mail que você informa ao se inscrever (e o nome, se você o fornecer), a data do seu consentimento e da confirmação do e-mail e, se você responder à enquete no fim de uma edição, a sua avaliação.</p>
          <h2>Para que usamos</h2>
          <p>Para enviar a newsletter e os e-mails ligados a ela (confirmação de inscrição, boas-vindas). Não vendemos nem cedemos a sua lista de e-mail a terceiros.</p>
          <h2>Mensagens que você nos envia</h2>
          <p>Ao responder uma edição, você concorda que sua mensagem pode ser lida e, se for o caso, citada em edições futuras, identificada apenas pelo primeiro nome. Escreva “não publicar” se preferir que fique só entre nós.</p>
          <h2>Com quem os dados são tratados</h2>
          <p>Usamos prestadores para operar o site: hospedagem e medição de audiência (Vercel), banco de dados (Supabase) e envio de e-mails (Sender ou Brevo). Eles tratam os dados em nosso nome e só para essa finalidade.</p>
          <h2>Base legal</h2>
          <p>O seu consentimento, dado ao se inscrever e confirmado pelo link enviado ao seu e-mail.</p>
          <h2>Por quanto tempo guardamos</h2>
          <p>Enquanto a sua inscrição estiver ativa. Se você cancelar, mantemos o registro mínimo para não voltar a enviar e-mails a você; se pedir a exclusão, apagamos os seus dados.</p>
          <h2>Seus direitos</h2>
          <p>Você pode pedir acesso, correção, exclusão dos seus dados e a revogação do consentimento a qualquer momento. Para cancelar a newsletter, use o link “Cancelar inscrição” no rodapé de qualquer edição. Para os demais pedidos, escreva para <a href={`mailto:${S.emailContato}`}>{S.emailContato}</a>.</p>
          <h2>Cookies e medição de audiência</h2>
          <p>O site não usa cookies de publicidade. Para entender quantas pessoas visitam e quais edições são lidas, usamos o Vercel Web Analytics, que registra visitas e eventos de forma agregada (por exemplo: assinatura enviada ou clique para ler uma edição), sem enviar seu e-mail, seu nome ou o texto que você digita. Cookies técnicos são usados apenas na área administrativa e para lembrar, neste aparelho, que você já é assinante.</p>
        </div>
      </div>
    </SiteLayout>
  );
}
