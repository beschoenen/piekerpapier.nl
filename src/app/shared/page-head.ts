import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { exercise } from '../core/exercises';
import { Icon } from './icon';
import { RuledFit } from './ruled-fit';

/** Header band at the top of every exercise page. */
@Component({
  selector: 'pp-page-head',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, RuledFit],
  template: `
    <header class="head" ppRuledFit>
      <div class="narrow margin-line">
        <a routerLink="/" class="back" i18n="@@head.back">&larr; Alle oefeningen</a>
        <div class="title">
          <span class="ico"><pp-icon [d]="ex().icon" [size]="34" /></span>
          <h1 [attr.title]="ex().title">{{ ex().title }}</h1>
        </div>
        <p class="lead"><ng-content /></p>
        <p class="hand time" i18n="@@head.duration">duurt ongeveer {{ ex().minutes }}</p>
      </div>
    </header>
  `,
  styles: `
    /* No top padding: RuledFit adds 0 to 31px on top, and the back link has its own touch space. One empty row (32px) at the bottom. */
    .head { padding: 0 0 32px; }
    .narrow { padding-left: 58px; }
    /* End the red margin line on the bottom edge of the header: the 32px bottom padding. */
    .margin-line::before { bottom: -32px; }
    .back { display: inline-flex; align-items: center; min-height: 44px; font-size: 15px; font-weight: 600; text-decoration: none; }
    /* Icon and title side by side; the title moves under the icon only when its full text does not fit next to it. */
    .title { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin: 6px 0 10px; }
    .ico { width: 56px; height: 56px; flex: none; border-radius: 50%; background: var(--marker); color: var(--marker-ink); display: grid; place-items: center; }
    /*
     * One line. flex-basis auto is the full text width: that decides the wrap under the icon.
     * If it does not fit on its own line either, cut it off with an ellipsis. line-height keeps descenders inside the clip.
     */
    h1 { flex: 1 1 auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25; }
    .lead { font-size: 18px; max-width: 62ch; margin: 0; }
    /*
     * Write the duration on the last ruled line above the empty bottom row. Caveat: ascender .96em, descender .3em.
     * In a 32px line box at 24px the baseline is 8px above the box bottom. Move the text down 6px, so it sits
     * 2px above the line, like handwriting.
     */
    .time { color: var(--pen); font-size: 24px; line-height: 32px; margin: 14px 0 0; position: relative; top: 6px; }
    @media (max-width: 520px) {
      .narrow { padding-left: 52px; }
      .ico { width: 46px; height: 46px; }
    }
  `,
})
export class PageHead {
  readonly slug = input.required<string>();
  protected readonly ex = computed(() => exercise(this.slug()));
}
