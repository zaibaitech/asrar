/** The home page for a UI language: `/`, `/fr`, `/ar` or `/ur`. */
export function localizedHomeHref(lang: string | null | undefined): string {
  return lang === 'fr' || lang === 'ar' || lang === 'ur' ? `/${lang}` : '/';
}
