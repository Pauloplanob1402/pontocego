import Link from 'next/link';
import SiteLayout from '../components/SiteLayout';
import SubscribeForm from '../components/SubscribeForm';
import { createAdminClient } from '../lib/supabase/adminClient';

export const SECOES = [
  { nome: 'Espelho do Dia', texto: 'Um gancho curto e psicológico para abrir a manhã.' },
  { nome: 'O Ângulo Morto', texto: 'A história principal: fato, psicologia e narrativa, com uma ideia-chave para levar.' },
  { nome: 'No Radar', texto: 'Notas curtas de política, tecnologia e mundo, cada uma com uma leitura afiada do ponto cego.' },
  { nome: 'Fora de Série', texto: 'Um dado, estudo ou curiosidade inesperada que rende conversa.' },
  { nome: 'A Pausa', texto: 'Fechamento humano, uma indicação cultural e uma pergunta para você responder.' },
];

export async function getStaticProps() {
  let latest = null;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('newsletters')
      .select('id, title, subject, preheader, sent_at')
      .eq('status', 'sent')
      .order('sent_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    latest = data || null;
  } catch (err) {
    console.error('Home sem edição (Supabase não configurado?):', err.message);
  }
  return { props: { latest }, revalidate: 60 };
}

export default function Home({ latest }) {
  return (
    <SiteLayout active="inicio" path="/">
      <div className="espelho">
        <span className="kicker">Espelho do Dia</span>
        <p>O que está acontecendo enquanto todo mundo olha para o mesmo lugar?</p>
        <p className="sub">Todo dia, uma história, um dado e uma pergunta que mostram o ponto cego por trás das notícias.</p>
      </div>

      <div className="cols">
        <div className="story">
          <span className="kicker">{latest ? 'Edição mais recente' : 'Em breve'}</span>
          {latest ? (
            <>
              <h2 className="big">{latest.title}</h2>
              {latest.preheader && <p className="dek">{latest.preheader}</p>}
              <p className="byline">
                {latest.sent_at && new Date(latest.sent_at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <Link className="ghost" href={`/edicoes/${latest.id}`}>Ler a edição</Link>
            </>
          ) : (
            <>
              <h2 className="big">A primeira edição está a caminho.</h2>
              <p className="dek">Assine para receber o Ponto Cego assim que sair.</p>
            </>
          )}
          <SubscribeForm />
        </div>
        <aside>
          <span className="kicker">Em toda edição</span>
          <ul className="sections-list">
            {SECOES.map((s) => (
              <li key={s.nome}><b>{s.nome}</b><span>{s.texto}</span></li>
            ))}
          </ul>
        </aside>
      </div>
    </SiteLayout>
  );
}
