// Fontes auto-hospedadas via next/font/google (baixadas uma vez no build, servidas do mesmo domínio).
// Único caminho de fontes do site: usado em pages/_app.js, que expõe --font-display e --font-body
// em :root; styles/globals.css as referencia em --serif e --sans (admin.css herda de lá).
//
// Identidade Ponto Cego: títulos em Playfair Display (serifa editorial), texto em Inter.
import { Playfair_Display, Inter } from 'next/font/google';

export const display = Playfair_Display({
  weight: ['700', '900'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  display: 'swap',
});

export const body = Inter({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
});
