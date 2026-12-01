/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // O site público do Ponto Cego (home, arquivo, sobre, assinar) é estático e vive em
  // public/site. A página inicial é servida a partir dele sem mudar o endereço.
  async rewrites() {
    return {
      beforeFiles: [{ source: '/', destination: '/site/index.html' }],
    };
  },

  async redirects() {
    return [{ source: '/index.html', destination: '/', permanent: true }];
  },
};

module.exports = nextConfig;
