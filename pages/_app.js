import "../styles/globals.css";
import "../styles/admin.css";
import { display, body } from "../lib/fonts";

export default function App({ Component, pageProps }) {
  return (
    <>
      <style jsx global>{`
        :root {
          --font-display: ${display.style.fontFamily};
          --font-body: ${body.style.fontFamily};
        }
      `}</style>
      <Component {...pageProps} />
    </>
  );
}
