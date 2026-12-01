// Página pública de leitura de uma edição já enviada: é para onde apontam os
// botões de compartilhar do e-mail. Pública de propósito, para que um link
// compartilhado funcione para quem ainda não assina.
import SiteLayout from '../../components/SiteLayout';
import SubscribeForm from '../../components/SubscribeForm';
import { BRAND } from '../../lib/brand';
import { createAdminClient } from '../../lib/supabase/adminClient';
import { renderNewsletter } from '../../lib/newsletter/render';

export async function getServerSideProps({ params }) {
  const admin = createAdminClient();
  const { data: newsletter } = await admin
    .from('newsletters')
    .select('id, title, subject, preheader, content_html, hero_image_url, audio_url, sent_at, status')
    .eq('id', params.id)
    .eq('status', 'sent')
    .maybeSingle();

  if (!newsletter) return { notFound: true };

  // Leitor público/anônimo — sem nome para personalizar.
  const bodyHtml = renderNewsletter(newsletter.content_html, { nome: '', email: '' });

  return { props: { newsletter: { ...newsletter, bodyHtml } } };
}

export default function EdicaoPublicaPage({ newsletter }) {
  const dataFormatada = newsletter.sent_at
    ? new Date(newsletter.sent_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
    : '';

  return (
    <SiteLayout
      title={`${newsletter.title} — ${BRAND.nome}`}
      description={newsletter.preheader || newsletter.subject}
      active="edicoes"
      path={`/edicoes/${newsletter.id}`}
      ogImage={newsletter.hero_image_url || '/og-image.png'}
    >
      <article className="reading">
        <span className="kicker">{dataFormatada}</span>
        <h1>{newsletter.title}</h1>

        {newsletter.audio_url && (
          <div id="ouvir" style={{ margin: '20px 0', padding: '14px 16px', border: '1px solid var(--rule)', background: 'var(--paper-2)' }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Ouça esta edição</div>
            <audio controls preload="none" src={newsletter.audio_url} style={{ width: '100%' }}>
              Seu navegador não toca áudio.
            </audio>
          </div>
        )}

        {newsletter.hero_image_url && <img src={newsletter.hero_image_url} alt="" style={{ width: '100%', height: 'auto', margin: '20px 0' }} />}

        <div className="edition-body" dangerouslySetInnerHTML={{ __html: newsletter.bodyHtml }} />
      </article>
      <SubscribeForm id="assine" final />
    </SiteLayout>
  );
}
