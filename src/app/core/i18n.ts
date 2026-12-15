/** Public site address, used for canonical URLs, hreflang and the sitemap. */
export const SITE_URL = 'https://piekerpapier.nl';

/** Fill these in before launch. Empty values are hidden on the site. */
export const SITE_OWNER = '';
export const CONTACT_EMAIL = '';
export const REPO_URL = 'https://github.com/beschoenen/piekerpapier.nl';

export interface SiteLocale {
  /** BCP 47 code, as used by Angular. */
  code: string;
  /** URL prefix without slashes. The default language has no prefix. */
  path: string;
  /** Name of the language in that language. */
  label: string;
  /** Open Graph locale. */
  og: string;
}

/**
 * Languages that are built and published.
 * To add a language: add it to `i18n.locales` in angular.json, add a translation
 * file in src/locale, and add an entry here.
 */
export const LOCALES: SiteLocale[] = [
  { code: 'nl', path: '', label: 'Nederlands', og: 'nl_NL' },
  { code: 'en', path: 'en', label: 'English', og: 'en_GB' },
];

export const DEFAULT_LOCALE = LOCALES[0];

/** The locale of the current build. */
export function currentLocale(): SiteLocale {
  const code = (typeof $localize !== 'undefined' && $localize.locale) || DEFAULT_LOCALE.code;
  return LOCALES.find((l) => l.code === code || code.startsWith(l.code + '-')) ?? DEFAULT_LOCALE;
}

/** Absolute URL of a route path (for example `/g-schema`) in a locale. */
export function localeUrl(locale: SiteLocale, path: string): string {
  const clean = path === '/' ? '' : path.replace(/\/$/, '');
  const prefix = locale.path ? '/' + locale.path : '';
  return SITE_URL + prefix + (clean || (prefix ? '/' : '/'));
}
