import { useEffect, useRef } from "react";
import Link from "next/link";
import { temasMenu } from "../lib/site";
import { EditionCard } from "./EditionView";

/** Filtro por tema: links (cada tema tem sua URL). Rolagem horizontal no mobile. */
export function Chips({ ativo }) {
  const row = useRef(null);
  // No mobile, o tema ativo pode estar fora da tela: centraliza só a faixa de chips (sem rolar a página).
  useEffect(() => {
    const box = row.current;
    const on = box && box.querySelector('[aria-current="page"]');
    if (!box || !on) return;
    box.scrollLeft = Math.max(0, on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2);
  }, [ativo]);
  return (
    <nav className="filtro" aria-label="Filtrar por tema">
      <div className="filtro-in" ref={row}>
        <Link className="chip" href="/arquivo" aria-current={!ativo ? "page" : undefined}>Todos</Link>
        {temasMenu.map((t) => (
          <Link key={t.id} className="chip" href={`/tema/${t.id}`} aria-current={ativo === t.id ? "page" : undefined}>{t.nome}</Link>
        ))}
      </div>
    </nav>
  );
}

/** Lista de edições (ou estado vazio). */
export function EditionList({ cards, vazio }) {
  if (!cards.length) return vazio;
  return <div className="ed-list">{cards.map((e) => <EditionCard key={e.id} e={e} />)}</div>;
}

export function EmptyState({ titulo, texto, href, link }) {
  return (
    <div className="vazio">
      <h2>{titulo}</h2>
      <p>{texto}</p>
      <Link className="btn" href={href}>{link}</Link>
    </div>
  );
}
