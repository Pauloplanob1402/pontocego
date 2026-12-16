import { useSite } from "./SiteLayout";
import { waUrl, editionShareText, shareUrl, triggerLine } from "../lib/share";

// Contágio, partes 1 e 2: gatilho de uma linha + mandar a pergunta para um amigo. Link real do WhatsApp
// (âncora, não popup de script) com mensagem pronta e link da edição.
export default function ShareBar({ title, pontoCego, pergunta, permalink, min }) {
  const { copy } = useSite();
  const msg = editionShareText({ title, pontoCego, pergunta, permalink, min });
  return (
    <section className="lt-share" aria-label="Mandar esta pergunta para um amigo">
      <span className="kicker">Você percebeu o ponto cego?</span>
      <p><strong>{triggerLine({ title, pontoCego, pergunta })}</strong></p>
      <p>Manda esta pergunta para um amigo e vê se ele percebe também. A mensagem já vai pronta.</p>
      <div className="lt-share-acts">
        <a className="btn btn-wa" href={waUrl(msg)} target="_blank" rel="noopener noreferrer">Mandar a pergunta no WhatsApp</a>
        <button type="button" className="btn btn-ghost" onClick={() => copy(shareUrl(permalink), "Link copiado.")}>Copiar link</button>
      </div>
    </section>
  );
}
