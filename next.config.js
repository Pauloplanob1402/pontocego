/** @type {import("next").NextConfig} */
module.exports = {
  reactStrictMode: true,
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
    return [{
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
