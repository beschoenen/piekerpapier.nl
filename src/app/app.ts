import { ChangeDetectionStrategy, Component, DOCUMENT, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { environment } from '../environments/environment';
import { currentLocale, LOCALES, SiteLocale } from './core/i18n';
import { Seo } from './core/seo';
import { isBrowser, Storage } from './core/storage';
import { Toast } from './core/toast';

const NOT_EXERCISES = ['/mijn-gegevens', '/over'];

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: {
    '(document:keydown.escape)': 'menuOpen.set(false)',
    '(document:click)': 'menuOpen.set(false)',
  },
})
export class App {
  private readonly storage = inject(Storage);
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);
  protected readonly toast = inject(Toast);
  // During prerendering there is no storage, so the banner is not part of the static HTML.
  protected readonly showBanner = signal(isBrowser && !this.storage.get('banner-gesloten', false));
  protected readonly menuOpen = signal(false);
  protected readonly year = new Date().getFullYear();
  protected readonly otherLocales = LOCALES.filter((l) => l.code !== currentLocale().code);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: '/' },
  );
  protected readonly onExercises = () => !NOT_EXERCISES.some((p) => this.url().startsWith(p));

  constructor() {
    inject(Seo).init();
    effect(() => this.doc.documentElement.classList.toggle('banner-open', this.showBanner()));
  }

  protected toggleMenu(e: Event): void {
    e.stopPropagation();
    this.menuOpen.update((v) => !v);
  }

  protected closeBanner(): void {
    this.showBanner.set(false);
    this.storage.set('banner-gesloten', true);
  }

  /** Link to the same page in another language. Those are separate builds, so this is a full page load. */
  protected localeHref(l: SiteLocale): string {
    const path = this.url();
    if (environment.useHash) {
      // Preview build: each language is a folder next to the other.
      const here = currentLocale();
      const up = here.path ? '../' : '';
      return `${up}${l.path ? l.path + '/' : ''}index.html#${path}`;
    }
    return (l.path ? '/' + l.path : '') + (path === '/' && l.path ? '/' : path);
  }
}
