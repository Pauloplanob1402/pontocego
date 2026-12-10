// Categoria principal da edição: UMA só, a da história principal — nunca a do Radar.
// As edições 004–014 foram etiquetadas com os temas do Radar (quase todas "Política");
// o mapa abaixo corrige a exibição e o filtro sem mexer no banco. Edições novas já
// nascem com uma categoria só (parser e painel).
const CATEGORIA_POR_NUMERO = {
  "004": ["tecnologia", "Tecnologia/Negócios"],
  "005": ["comportamento", "Comportamento/Sociabilidade"],
  "006": ["cultura", "Cultura/Esporte"],
  "007": ["mundo", "Mundo/Meio ambiente"],
  "008": ["comportamento", "Comportamento/Cognição"],
  "009": ["negocios", "Negócios"],
  "010": ["comportamento", "Comportamento/Saúde e trabalho"],
  "011": ["comportamento", "Comportamento/Hábitos"],
  "012": ["comportamento", "Comportamento/Família"],
  "013": ["comportamento", "Comportamento/Aprendizagem"],
  "014": ["comportamento", "Comportamento/Finanças pessoais"],
};
export function categoriaPrincipal(e) {
  const fixa = CATEGORIA_POR_NUMERO[String(e.id)];
  if (fixa) return { id: fixa[0], nome: fixa[1] };
  const id = (e.tags || [])[0] || "comportamento";
  return { id, nome: null }; // nome null = usa o nome do tema
}
