// Nome do leitor no navegador. Fica em localStorage (chave "pc_nome") quando ele se cadastra ou quando chega por
// um link de e-mail com ?n=Nome. As páginas públicas são cacheadas, então o nome só entra depois que a página abre.
import { useEffect, useState } from "react";
import { safeGreetingName, firstName } from "./names";

const KEY = "pc_nome";
const EVT = "pc-nome";

export function storedName() {
  try { return firstName(window.localStorage.getItem(KEY) || ""); } catch (_) { return ""; }
}
export function storeName(nome) {
  const n = firstName(nome);
  if (!n) return;
  try { window.localStorage.setItem(KEY, n); window.dispatchEvent(new Event(EVT)); } catch (_) { /* navegador sem storage: segue sem lembrar */ }
}

export function useReaderName() {
  const [nome, setNome] = useState("");
  useEffect(() => {
    // Link do e-mail ("Ler no site") traz ?n=Nome: guarda e limpa o endereço.
    try {
      const url = new URL(window.location.href);
      const vindo = safeGreetingName(url.searchParams.get("n"));
      if (url.searchParams.has("n")) {
        if (vindo) storeName(vindo);
        url.searchParams.delete("n");
        window.history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
      }
    } catch (_) { /* sem URL API: ignora */ }
    const ler = () => setNome(storedName());
    ler();
    window.addEventListener(EVT, ler);
    window.addEventListener("storage", ler);
    return () => { window.removeEventListener(EVT, ler); window.removeEventListener("storage", ler); };
  }, []);
  return nome;
}
