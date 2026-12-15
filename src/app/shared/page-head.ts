import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { exercise } from '../core/exercises';
import { Icon } from './icon';

/** Header band at the top of every exercise page. */
@Component({
  selector: 'pp-page-head',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon],
  template: `
    <header class="head ruled">
      <div class="narrow margin-line">
        <a routerLink="/" class="back" i18n="@@head.back">&larr; Alle oefeningen</a>
        <div class="title">
          <span class="ico"><pp-icon [d]="ex().icon" [size]="34" /></span>
          <h1>{{ ex().title }}</h1>
        </div>
        <p class="lead"><ng-content /></p>
        <p class="hand time" i18n="@@head.duration">duurt ongeveer {{ ex().minutes }}</p>
      </div>
    </header>
  `,
  styles: `
    .head { padding: 22px 0 26px; border-bottom: 1px solid var(--rule); }
    .narrow { padding-left: 58px; }
    .back { display: inline-flex; align-items: center; min-height: 44px; font-size: 15px; font-weight: 600; text-decoration: none; }
    .title { display: flex; align-items: center; gap: 14px; margin: 6px 0 10px; }
    .ico { width: 56px; height: 56px; flex: none; border-radius: 50%; background: var(--marker); color: var(--marker-ink); display: grid; place-items: center; }
    h1 { hyphens: auto; overflow-wrap: break-word; }
    .lead { font-size: 18px; max-width: 62ch; margin: 0; }
    .time { color: var(--pen); font-size: 24px; margin: 6px 0 0; }
    @media (max-width: 520px) {
      .narrow { padding-left: 52px; }
      .title { flex-direction: column; align-items: flex-start; gap: 10px; }
      .ico { width: 46px; height: 46px; }
      h1 { font-size: clamp(28px, 7.6vw, 40px); }
    }
  `,
})
export class PageHead {
  readonly slug = input.required<string>();
  protected readonly ex = computed(() => exercise(this.slug()));
}
