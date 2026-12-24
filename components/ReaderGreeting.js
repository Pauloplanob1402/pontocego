import { useEffect, useState } from "react";
import { useReaderName } from "../lib/useReader";
import { saudacao, horaBrasilia } from "../lib/names";

// Saudação genérica ("Bom dia."), sem nome: visitante nunca vê o nome de outra pessoa
// guardado neste aparelho ou vindo de um link compartilhado.
// useReaderName continua chamado só para limpar o ?n= do endereço depois que a página abre.
// A página pública é cacheada; por isso a saudação entra no navegador, depois que a página abre,
// para não mostrar "Bom dia" numa página guardada e aberta à tarde.
export default function ReaderGreeting({ min = 0, className = "reader-hi" }) {
  useReaderName();
  const [pronto, setPronto] = useState(false);
  useEffect(() => { setPronto(true); }, []);
  if (!pronto) return null;
  const s = saudacao(horaBrasilia());
  return (
    <p className={className} aria-live="polite">
      {s}.{min ? ` Esta leitura leva ${min} min.` : ""}
    </p>
  );
}
