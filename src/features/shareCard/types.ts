/**
 * Share card ("reflection card") data. A card is drawn in the browser from
 * this object only, so anything that is not in it can never reach the image.
 *
 * PRIVACY: there is no field for a mother's name, a birth date or a
 * location, and `url` is built by shareCardUrl() from fixed values only.
 */

export type ShareCardTool = 'burj' | 'compatibility' | 'planet_of_the_day' | 'manazil';
export type ShareCardLang = 'en' | 'fr' | 'ar' | 'ur';

export interface ShareCardData {
  tool: ShareCardTool;
  lang: ShareCardLang;
  dir: 'ltr' | 'rtl';
  /** Tool name, e.g. "Burj of the Name". */
  toolName: string;
  /** Small label above the headline, e.g. "Reflection card". */
  eyebrow: string;
  /** Main result line, e.g. the burj or planet name. */
  headline: string;
  /** Optional Arabic form shown under the headline (planet / burj / mansion in Arabic). */
  arabic?: string;
  /** Second line, e.g. "Element: Fire". */
  subline?: string;
  /** One short reflection sentence (omitted when no translation exists). */
  reflection?: string;
  /** Large symbol drawn in the badge (emoji or astrological glyph). */
  symbol?: string;
  /** Only when the user turned on "show my first name": the first word of their own name. Never a mother's name. */
  firstName?: string;
  /** Fixed footer line ("For reflection, not prediction."). */
  disclaimer: string;
  /** "Scan to try it" */
  scanLabel: string;
  /** Short link shown on the card and encoded in the QR: tool page + UTM only. */
  url: string;
  /** Free cards carry a small asrar.app watermark (Plus removes it). */
  showWatermark: boolean;
  /** Accent colour (hex). */
  accent: string;
}
