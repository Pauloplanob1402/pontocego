import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="pt-BR">
      <Head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta name="theme-color" content="#FDFCF9" />
        {/* Aparelho de assinante (cookie pc_ok): marca <html> antes de pintar, para a edição não piscar o convite. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(/(?:^|;\\s*)pc_ok=1/.test(document.cookie))document.documentElement.className+=' pc-ok'}catch(e){}" }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
