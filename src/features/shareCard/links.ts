/**
 * The link printed on a share card and encoded in its QR code.
 *
 * It is ALWAYS the tool's public page in the card's language plus the
 * standard UTM tags (via withShareUtm, which drops every other query
 * parameter and the hash). It never carries names, mother's names, birth
 * dates, locations or results: the only inputs are the fixed tool id, the
 * fixed language and the fixed share source.
 */
import { equivalentLocalePath } from '@/src/lib/i18nRoutes';
import { SITE_URL, withShareUtm, type ShareSource } from '@/src/lib/shareUrl';
import type { ShareCardLang, ShareCardTool } from './types';

export const TOOL_PATHS: Readonly<Record<ShareCardTool, string>> = {
  burj: '/name-and-mother-burj',
  compatibility: '/compatibility',
  planet_of_the_day: '/planet-of-the-day',
  manazil: '/manazil',
};

/** Locale page of the tool: /ar/..., /fr/..., /ur/... or the English path. */
export function toolPathFor(tool: ShareCardTool, lang: ShareCardLang): string {
  const enPath = TOOL_PATHS[tool];
  return equivalentLocalePath(enPath, lang) ?? enPath;
}

/** UTM-tagged absolute link for the card / QR / WhatsApp text. */
export function shareCardUrl(tool: ShareCardTool, lang: ShareCardLang, source: ShareSource = 'whatsapp'): string {
  return withShareUtm(`${SITE_URL}${toolPathFor(tool, lang)}`, source, { content: `card-${TOOL_PATHS[tool].slice(1)}` });
}

/** Human-readable short form printed on the card: "asrar.app/ar/manazil". */
export function displayUrl(tool: ShareCardTool, lang: ShareCardLang): string {
  return `asrar.app${toolPathFor(tool, lang)}`;
}
