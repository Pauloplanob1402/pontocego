import Link from 'next/link';
import SiteLayout from '../../components/SiteLayout';
import { createAdminClient } from '../../lib/supabase/adminClient';
import { BRAND } from '../../lib/brand';

export async function getServerSideProps() {
  const admin = createAdminClient();
  const { data } = await admin
    .from('newsletters')
    .select('id, title, preheader, sent_at')
    .eq('status', 'sent')
    .order('sent_at', { ascending: false })
    .limit(200);
  return { props: { items: data || [] } };
}

export default function Arquivo({ items }) {
  return (
    <SiteLayout title={`Arquivo — ${BRAND.nome}`} active="edicoes" path="/edicoes" description="Todas as edições já enviadas do Ponto Cego.">
      <div className="wrap">
      <div className="pagehead">
        <span className="kicker">Arquivo</span>
        <h1>Todas as edições</h1>
        <p className="muted">Leia o que já saiu, na ordem do mais recente.</p>
      </div>
      {items.length === 0 && <p className="muted" style={{ textAlign: 'center' }}>Ainda não há edições publicadas.</p>}
      <div className="cards">
        {items.map((n) => (
          <Link key={n.id} href={`/edicoes/${n.id}`} className="card">
            <span className="meta">{n.sent_at && new Date(n.sent_at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <h3>{n.title}</h3>
            {n.preheader && <p className="pb">{n.preheader}</p>}
          </Link>
        ))}
      </div>
      </div>
    </SiteLayout>
  );
}
