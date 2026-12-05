/** @type {import("next").NextConfig} */
module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      // Página legada (lia a tabela antiga "newsletters"): o arquivo oficial é /arquivo.
      { source: "/edicoes", destination: "/arquivo", permanent: true },
      // Página duplicada de privacidade: a oficial é /privacidade.
      { source: "/politica-de-privacidade", destination: "/privacidade", permanent: true },
    ];
  },
  async rewrites() {
    return [
      // Convidado por indicação (?r=id) -> opt-out da indicação; leitor da lista (?t= ou ?token=) -> descadastro.
      { source: "/descadastrar", has: [{ type: "query", key: "r" }], destination: "/api/referral/optout" },
      { source: "/descadastrar", destination: "/api/unsubscribe" },
    ];
  },
  async headers() {
    return [
      // Arquivos fixos (ícone e imagem de compartilhamento): o navegador guarda por 1 dia.
      { source: "/(favicon.svg|og.png)", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};
