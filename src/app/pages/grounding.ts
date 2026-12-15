import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { scrollTop } from '../core/storage';
import { PageHead } from '../shared/page-head';

interface Sense {
  n: number;
  zin: string;
  vraag: string;
  tip: string;
}

const SENSES: Sense[] = [
  { n: 5, zin: $localize`:@@g54.see:zien`, vraag: $localize`:@@g54.see.q:Noem 5 dingen die je kunt zien.`, tip: $localize`:@@g54.see.tip:Kijk om je heen. Let op kleuren, vormen en kleine details, zoals een vlek op de muur.` },
  { n: 4, zin: $localize`:@@g54.feel:voelen`, vraag: $localize`:@@g54.feel.q:Noem 4 dingen die je kunt voelen.`, tip: $localize`:@@g54.feel.tip:Je voeten op de vloer, de stof van je kleding, de stoel onder je, de temperatuur van de lucht.` },
  { n: 3, zin: $localize`:@@g54.hear:horen`, vraag: $localize`:@@g54.hear.q:Noem 3 dingen die je kunt horen.`, tip: $localize`:@@g54.hear.tip:Luister naar geluiden dichtbij en ver weg: verkeer, je eigen adem, een apparaat.` },
  { n: 2, zin: $localize`:@@g54.smell:ruiken`, vraag: $localize`:@@g54.smell.q:Noem 2 dingen die je kunt ruiken.`, tip: $localize`:@@g54.smell.tip:Ruik je niets? Pak iets erbij, zoals je mouw, koffie of zeep. Of noem een geur die je lekker vindt.` },
  { n: 1, zin: $localize`:@@g54.taste:proeven`, vraag: $localize`:@@g54.taste.q:Noem 1 ding dat je kunt proeven.`, tip: $localize`:@@g54.taste.tip:Wat proef je nu in je mond? Je kunt ook een slok water nemen.` },
];

@Component({
  selector: 'pp-grounding',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHead],
  template: `
    <pp-page-head slug="5-4-3-2-1">
      <ng-container i18n="@@g54.intro">Als je hoofd op hol slaat, helpen je zintuigen je terug naar het hier en nu. Ga stap voor stap. Zeg het hardop, denk het, of typ het in. Niets wordt bewaard.</ng-container>
    </pp-page-head>

    <div class="narrow section">
      <ol class="dots" [attr.aria-label]="t.progress">
        @for (s of senses; track s.n; let i = $index) {
          <li [class.on]="i <= index() || done()" [class.cur]="i === index() && !done()" [attr.aria-current]="i === index() && !done() ? 'step' : null">
            <span class="hand" aria-hidden="true">{{ s.n }}</span><span class="small">{{ s.zin }}</span>
          </li>
        }
      </ol>

      @if (!done()) {
        <section class="card big" aria-labelledby="g54-q">
          <p class="hand n" aria-hidden="true">{{ sense().n }}</p>
          <h2 #heading tabindex="-1" id="g54-q">{{ sense().vraag }}</h2>
          <p class="muted">{{ sense().tip }}</p>
          @for (s of [sense()]; track s.zin) {
            <div class="inputs">
              @for (x of slots(); track $index) {
                <input type="text" [attr.aria-label]="s.zin + ' ' + ($index + 1)" [placeholder]="($index + 1) + '.'" autocomplete="off" />
              }
            </div>
          }
          <div class="actions">
            @if (index() > 0) {
              <button type="button" class="btn quiet" (click)="prev()" i18n="@@g54.prev">Vorige</button>
            }
            <button type="button" class="btn pri" (click)="next()">
              @if (index() === senses.length - 1) { <ng-container i18n="@@g54.finish">Afronden</ng-container> } @else { <ng-container i18n="@@g54.next">Volgende</ng-container> }
            </button>
          </div>
        </section>
      } @else {
        <section class="card big" aria-labelledby="g54-done">
          <p class="hand n" aria-hidden="true">&#10003;</p>
          <h2 #heading tabindex="-1" id="g54-done" i18n="@@g54.done.title">Je bent hier, nu.</h2>
          <p i18n="@@g54.done.text">Adem een paar keer rustig in en uit. Merk op hoe je je nu voelt, vergeleken met daarnet.</p>
          <div class="actions">
            <button type="button" class="btn pri" (click)="restart()" i18n="@@g54.again">Nog een keer</button>
            <a routerLink="/ademhaling" class="btn" i18n="@@g54.toBreath">Naar ademhaling</a>
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    .dots { list-style: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; padding: 0; margin: 0 0 16px; }
    .dots li { display: grid; justify-items: center; padding: 8px 2px; border-radius: 12px; background: var(--sheet); color: var(--muted); }
    .dots li .hand { font-size: 30px; line-height: 1; }
    .dots li .small { font-size: 13px; }
    .dots li.on { background: var(--pen); color: var(--pen-ink); }
    .dots li.cur { background: var(--marker); color: var(--marker-ink); }
    .big { padding: 24px; }
    .n { font-size: 72px; line-height: 1; color: var(--pen); margin: 0; }
    h2 { margin: 6px 0 8px; }
    .inputs { display: grid; gap: 8px; margin-top: 14px; }
  `,
})
export class Grounding {
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  protected readonly t = { progress: $localize`:@@g54.progress:Voortgang` };
  protected readonly senses = SENSES;
  protected readonly index = signal(0);
  protected readonly done = signal(false);
  protected readonly sense = computed(() => SENSES[this.index()]);
  protected readonly slots = computed(() => Array.from({ length: this.sense().n }));

  private focusHeading(): void {
    scrollTop();
    afterNextRender(() => this.heading()?.nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }

  protected next(): void {
    if (this.index() === SENSES.length - 1) this.done.set(true);
    else this.index.update((i) => i + 1);
    this.focusHeading();
  }

  protected prev(): void {
    this.index.update((i) => Math.max(0, i - 1));
    this.focusHeading();
  }

  protected restart(): void {
    this.index.set(0);
    this.done.set(false);
    this.focusHeading();
  }
}
