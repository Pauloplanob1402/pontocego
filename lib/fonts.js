// Fontes auto-hospedadas via next/font/google (baixadas uma vez no build, servidas do mesmo domínio).
// Usadas em pages/_app.js, que expõe --font-display e --font-body em :root; styles/globals.css as
// referencia em --serif e --sans (o painel admin herda de lá).
//
// Identidade Ponto Cego: títulos em Playfair Display (serifa editorial), texto em Inter.
// Sem a lista "weight": o Next carrega a fonte VARIÁVEL (um arquivo cobre todos os pesos). Antes eram
// 8 arquivos (4 pesos de Inter + 2 pesos x 2 estilos de Playfair); agora são 3.
import { Playfair_Display, Inter } from 'next/font/google';

export const display = Playfair_Display({
  style: ['normal', 'italic'], // itálico só em citações e linha fina
  subsets: ['latin'],
  display: 'swap',
});

export const body = Inter({
  subsets: ['latin'],
  display: 'swap',
});
