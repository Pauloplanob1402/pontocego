// Lista pública das edições já enviadas (alimenta o arquivo do site e o sitemap).
// Só devolve campos públicos de newsletters com status 'sent'.
import { createAdminClient } from '../../lib/supabase/adminClient';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('newsletters')
      .select('id, title, preheader, sent_at, hero_image_url')
      .eq('status', 'sent')
      .order('sent_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return res.status(200).json({ editions: data || [] });
  } catch (err) {
    console.error('Falha ao listar edições:', err.message);
    return res.status(200).json({ editions: [] }); // o site continua funcionando com o conteúdo estático
  }
}
