import { adminCss } from "../styles/adminStyles";

/** CSS do painel. Renderizado só nas telas /admin (login, senha e AdminLayout), nunca nas páginas públicas. */
export default function AdminStyles() {
  return <style dangerouslySetInnerHTML={{ __html: adminCss }} />;
}
