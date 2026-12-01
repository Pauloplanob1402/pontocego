// Fontes auto-hospedadas via next/font/google (baixadas uma vez no build, servidas do mesmo domínio).
// Usado só em pages/_document.js. As variáveis CSS (--font-display, --font-body, --font-ibm-plex-mono)
// são aplicadas na tag <Html>, e styles/globals.css as referencia em --display/--body/--mono.
//
// Identidade Ponto Cego: títulos em Playfair Display (serifa editorial), texto em Inter,
// IBM Plex Mono nas etiquetas do painel.
import { Playfair_Display, Inter, IBM_Plex_Mono } from 'next/font/google';

export const display = Playfair_Display({
  weight: ['700', '900'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const body = Inter({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export const ibmPlexMono = IBM_Plex_Mono({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});
