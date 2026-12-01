// Personalização da newsletter: substitui {{nome}} e {{email}} pelos dados reais
// do assinante antes do envio. Nunca deixa a variável "vazando" no e-mail final.

export function renderNewsletter(template, subscriber) {
  if (!template) return '';

  const nome = (subscriber?.nome || '').trim();
  const email = subscriber?.email || '';

  let output = template.replace(/\{\{\s*nome\s*\}\}/gi, nome);
  output = output.replace(/\{\{\s*email\s*\}\}/gi, email);

  // Limpa saudações que ficariam estranhas sem nome: "Olá, ." -> "Olá."
  output = output.replace(/Olá,\s*\./gi, 'Olá.');
  output = output.replace(/Ol\u00e1,\s*,/gi, 'Olá,');
  // Remove qualquer variável não reconhecida que tenha sobrado, por segurança.
  output = output.replace(/\{\{\s*[a-zA-Z0-9_]+\s*\}\}/g, '');

  return output;
}

/**
 * Converte {{nome}}/{{email}} para as
 * variáveis do provedor ativo (`emailProvider.mergeTags`), que muda entre
 * Brevo ({{ contact.FIRSTNAME }}).
 */
export function toMergeTags(template, tags) {
  if (!template) return '';
  return template
    .replace(/\{\{\s*nome\s*\}\}/gi, () => tags.nome)
    .replace(/\{\{\s*email\s*\}\}/gi, () => tags.email);
}
