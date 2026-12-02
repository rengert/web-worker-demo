import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import type { Example } from './app.routes';
import { isLang, langs, SITE_URL, siteTitle } from './i18n';

/** Sets title, description, `<html lang>`, canonical and hreflang links for the current route. */
@Injectable({ providedIn: 'root' })
export class SeoTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let route = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    const lang = route.params['lang'];
    const example = route.data['example'] as Example | undefined;
    if (!isLang(lang) || !example) return;

    this.title.setTitle(`${example.title[lang]} · ${siteTitle[lang]}`);
    this.meta.updateTag({ name: 'description', content: example.description[lang] });
    this.document.documentElement.lang = lang;

    const head = this.document.head;
    head.querySelectorAll('link[data-seo]').forEach(link => link.remove());
    const addLink = (rel: string, href: string, hreflang?: string) => {
      const link = this.document.createElement('link');
      link.setAttribute('data-seo', '');
      link.rel = rel;
      link.href = href;
      if (hreflang) link.hreflang = hreflang;
      head.appendChild(link);
    };
    const url = (l: string) => `${SITE_URL}/${l}/${example.path}/`;
    addLink('canonical', url(lang));
    langs.forEach(l => addLink('alternate', url(l), l));
    addLink('alternate', url('en'), 'x-default');
  }
}
