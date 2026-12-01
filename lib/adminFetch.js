// Chama as rotas /api/admin/* mandando o token da sessão do administrador (só no navegador).
import { createClient } from "./supabase/browserClient";

export async function adminFetch(path, body, method = "POST") {
  const { data } = await createClient().auth.getSession();
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json", authorization: `Bearer ${data?.session?.access_token || ""}` },
    body: method === "GET" ? undefined : JSON.stringify(body || {}),
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}
