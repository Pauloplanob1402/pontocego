import { useSite } from "./SiteLayout";
import { waUrl, editionShareText, shareUrl } from "../lib/share";

// "Gostou? Mande para alguém." Link real do WhatsApp (âncora, não popup de script) com mensagem pronta e link da edição.
export default function ShareBar({ title, pontoCego, permalink, min }) {
  const { copy } = useSite();
  const msg = editionShareText({ title, pontoCego, permalink, min });
  return (
    <section className="lt-share" aria-label="Compartilhar esta edição">
      <span className="kicker">Gostou?</span>
      <p>Conhece alguém que ia gostar de enxergar este ponto cego? Mande agora, a mensagem já vai pronta.</p>
      <div className="lt-share-acts">
        <a className="btn btn-wa" href={waUrl(msg)} target="_blank" rel="noopener noreferrer">Compartilhar no WhatsApp</a>
        <button type="button" className="btn btn-ghost" onClick={() => copy(shareUrl(permalink), "Link copiado.")}>Copiar link</button>
      </div>
    </section>
  );
}
