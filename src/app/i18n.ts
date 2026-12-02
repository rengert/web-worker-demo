export const langs = ['en', 'de'] as const;
export type Lang = (typeof langs)[number];
export type Texts = Record<Lang, string>;

/** Public URL of the GitHub Pages deployment, used for canonical and hreflang links. */
export const SITE_URL = 'https://rengert.github.io/web-worker-demo';

export const siteTitle: Texts = {
  en: 'Angular Web Worker demo',
  de: 'Angular Web Worker Demo',
};

export const isLang = (value: unknown): value is Lang => langs.includes(value as Lang);
