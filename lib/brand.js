// Dados da marca em um só lugar (usados por layouts, e-mails e páginas).
export const BRAND = {
  nome: 'Ponto Cego',
  dominio: 'ptcego.com.br',
  url: (process.env.NEXT_PUBLIC_APP_URL || 'https://www.ptcego.com.br').replace(/\/$/, ''),
  emailContato: 'oi@ptcego.com.br',
  emailEdicao: 'edicao@ptcego.com.br',
  tagline: 'O detalhe psicológico por trás do que move o mundo, todo dia.',
  descricao:
    'Newsletter diária sobre política, tecnologia, comportamento, cultura e mundo, com um olhar psicológico sobre o que quase ninguém está vendo.',
};
