import { useReaderName } from "../lib/useReader";
import { saudacao } from "../lib/names";

// "Bom dia, Paulo." — aparece só para quem já se cadastrou neste aparelho ou chegou por um link do e-mail.
// A página pública é cacheada; por isso o nome entra no navegador, depois que a página abre.
export default function ReaderGreeting({ min = 0, className = "reader-hi" }) {
  const nome = useReaderName();
  if (!nome) return null;
  const s = saudacao(new Date().getHours());
  return (
    <p className={className} aria-live="polite">
      {s}, <b>{nome}</b>.{min ? ` Sua leitura de hoje leva ${min} min. Pegue o café.` : ""}
    </p>
  );
}
