/** Localized /plus URLs: /plus, /fr/plus, /ar/plus, /ur/plus (all noindex). */
export function plusHref(lang: string, sub = ''): string {
  const prefix = lang === 'fr' || lang === 'ar' || lang === 'ur' ? `/${lang}` : '';
  return `${prefix}/plus${sub}`;
}
