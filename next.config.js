/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // "Assine" aponta para o formulário na home.
      { source: '/assinar', destination: '/#assine', permanent: false },
    ];
  },
};

module.exports = nextConfig;
