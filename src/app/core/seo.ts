import { DOCUMENT, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { Meta } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, Router, TitleStrategy } from '@angular/router';
import { filter } from 'rxjs';
import { EXERCISES } from './exercises';
import { currentLocale, LOCALES, localeUrl, DEFAULT_LOCALE, SITE_URL } from './i18n';

export interface SeoData {
  description?: string;
  noindex?: boolean;
}

/**
 * Keeps the head of the document in step with the route: description, canonical,
 * hreflang alternates, Open Graph and structured data. Runs during prerendering,
 * so every static page carries its own tags.
 */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly doc = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly titles = inject(TitleStrategy);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));

  init(): void {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.update());
  }

  private update(): void {
    let snap: ActivatedRouteSnapshot = this.router.routerState.snapshot.root;
    while (snap.firstChild) snap = snap.firstChild;
    const data = snap.data as SeoData;
    const title = this.titles.buildTitle(this.router.routerState.snapshot) ?? 'Piekerpapier';
    const description = data.description ?? '';
    const path = this.router.url.split(/[?#]/)[0] || '/';
    const locale = currentLocale();
    const url = localeUrl(locale, path);

    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ name: 'robots', content: data.noindex ? 'noindex' : 'index, follow' });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: 'Piekerpapier' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:locale', content: locale.og });
    this.meta.updateTag({ property: 'og:image', content: SITE_URL + '/og.png' });
    this.meta.updateTag({ property: 'og:image:width', content: '1200' });
    this.meta.updateTag({ property: 'og:image:height', content: '630' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });

    this.setLink('canonical', url);
    this.doc.head.querySelectorAll('link[rel=alternate][hreflang]').forEach((l) => l.remove());
    if (!data.noindex) {
      for (const l of LOCALES) this.addAlternate(l.code, localeUrl(l, path));
      this.addAlternate('x-default', localeUrl(DEFAULT_LOCALE, path));
    }

    // Structured data is only written into the static HTML. The browser never
    // creates script elements, which keeps the strict Trusted Types policy intact.
    if (this.server) this.structuredData(path, title, description, url);
  }

  private setLink(rel: string, href: string): void {
    let link = this.doc.head.querySelector<HTMLLinkElement>(`link[rel=${rel}]`);
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', rel);
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private addAlternate(lang: string, href: string): void {
    const link = this.doc.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', lang);
    link.setAttribute('href', href);
    this.doc.head.appendChild(link);
  }

  private structuredData(path: string, title: string, description: string, url: string): void {
    const locale = currentLocale();
    const slug = path.replace(/^\//, '');
    const ex = EXERCISES.find((e) => e.slug === slug);
    let data: object | null = null;
    if (!slug) {
      data = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Piekerpapier',
        url,
        inLanguage: locale.code,
        description,
        hasPart: EXERCISES.map((e) => ({ '@type': 'WebPage', name: e.title, url: localeUrl(locale, '/' + e.slug) })),
      };
    } else if (ex) {
      data = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        url,
        inLanguage: locale.code,
        description,
        isAccessibleForFree: true,
        isPartOf: { '@type': 'WebSite', name: 'Piekerpapier', url: localeUrl(locale, '/') },
      };
    }
    this.doc.head.querySelectorAll('script[type="application/ld+json"]').forEach((s) => s.remove());
    if (!data) return;
    const script = this.doc.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    this.doc.head.appendChild(script);
  }
}
