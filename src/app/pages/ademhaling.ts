import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { isBrowser, Storage } from '../core/storage';
import { PageHead } from '../shared/page-head';

interface Phase {
  label: string;
  secs: number;
  /** Circle size at the end of the phase, 0 to 1. */
  size: number;
}

interface Pattern {
  id: string;
  naam: string;
  uitleg: string;
  phases: Phase[];
}

const IN = $localize`:@@breath.in:Adem in`;
const OUT = $localize`:@@breath.out:Adem uit`;
const HOLD = $localize`:@@breath.hold:Adem vasthouden`;

const PATTERNS: Pattern[] = [
  { id: 'rustig', naam: $localize`:@@breath.calm.name:Rustig ademen`, uitleg: $localize`:@@breath.calm.text:4 tellen in, 6 tellen uit. Een langere uitademing kan je helpen ontspannen.`, phases: [{ label: IN, secs: 4, size: 1 }, { label: OUT, secs: 6, size: 0 }] },
  { id: 'vierkant', naam: $localize`:@@breath.box.name:Vierkant ademen`, uitleg: $localize`:@@breath.box.text:4 tellen in, 4 vasthouden, 4 uit, 4 vasthouden. Fijn als je je wilt concentreren.`, phases: [{ label: IN, secs: 4, size: 1 }, { label: HOLD, secs: 4, size: 1 }, { label: OUT, secs: 4, size: 0 }, { label: HOLD, secs: 4, size: 0 }] },
  { id: '478', naam: '4-7-8', uitleg: $localize`:@@breath.478.text:4 tellen in, 7 vasthouden, 8 uit. Veel mensen gebruiken dit om tot rust te komen voor het slapen.`, phases: [{ label: IN, secs: 4, size: 1 }, { label: HOLD, secs: 7, size: 1 }, { label: OUT, secs: 8, size: 0 }] },
];

const DURATIONS = [1, 3, 5];

@Component({
  selector: 'pp-ademhaling',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHead],
  template: `
    <pp-page-head slug="ademhaling">
      <ng-container i18n="@@breath.intro">Ga rustig zitten en adem mee met de cirkel. Adem door je neus in en rustig uit. Word je duizelig of benauwd? Stop dan en adem weer gewoon.</ng-container>
    </pp-page-head>

    <div class="narrow section">
      <p class="caution small" i18n="@@breath.caution">Is vasthouden niet prettig, of heb je klachten aan hart of longen? Kies dan Rustig ademen.</p>

      <p class="lbl" id="breath-pattern" i18n="@@breath.choose">Kies een ademritme</p>
      <div class="chips" role="group" aria-labelledby="breath-pattern">
        @for (p of patterns; track p.id) {
          <button type="button" class="chip" [attr.aria-pressed]="pattern().id === p.id" (click)="choose(p)">{{ p.naam }}</button>
        }
      </div>
      <p class="muted expl">{{ pattern().uitleg }}</p>

      <div class="stage">
        <div class="ring" aria-hidden="true">
          <div class="circle" [class.still]="reduceMotion" [style.transform]="'scale(' + scale() + ')'" [style.transition-duration.s]="running() ? phase().secs : 0.6"></div>
          <span class="count">{{ running() ? count() : '' }}</span>
        </div>
        <p class="phase" aria-live="polite">
          @if (running()) { {{ phase().label }} } @else if (finished()) { <ng-container i18n="@@breath.finished">Klaar</ng-container> } @else { <ng-container i18n="@@breath.ready">Druk op Start</ng-container> }
        </p>
      </div>

      <div class="controls">
        <div class="chips" role="group" [attr.aria-label]="t.howLong">
          @for (d of durations; track d) {
            <button type="button" class="chip" [attr.aria-pressed]="minutes() === d" (click)="setMinutes(d)" [disabled]="running()" i18n="@@common.minutes">{{ d }} min</button>
          }
        </div>
        <div class="row">
          @if (!running()) {
            <button type="button" class="btn pri" (click)="start()" i18n="@@common.start">Start</button>
          } @else {
            <button type="button" class="btn pri" (click)="stop()" i18n="@@breath.stop">Stop</button>
          }
          <span class="hand left" role="timer">{{ remaining() }}</span>
        </div>
      </div>

      @if (finished()) {
        <div class="card done" role="status">
          <p class="hand big" i18n="@@breath.welldone">Goed gedaan.</p>
          <p i18n="@@breath.notice">Merk op hoe je je nu voelt. Je hebt {{ sessions() }} keer een ademhalingsoefening gedaan op dit apparaat.</p>
        </div>
      }
    </div>
  `,
  styles: `
    .caution { background: var(--sheet); border-left: 4px solid var(--pen); padding: 10px 14px; border-radius: 0 10px 10px 0; }
    .lbl { margin-top: 18px; }
    .expl { margin-top: 10px; }
    .stage { display: grid; justify-items: center; padding: 18px 0 8px; }
    .ring { position: relative; width: min(74vw, 320px); aspect-ratio: 1; border-radius: 50%; border: 2px dashed var(--line); display: grid; place-items: center; }
    .circle { position: absolute; inset: 6%; border-radius: 50%; background: var(--pen); box-shadow: inset 0 -12px 30px rgb(0 0 0 / .18); transition-property: transform; transition-timing-function: ease-in-out; }
    .circle.still { transform: none !important; }
    /* Figtree, not the hand font: its digits are upright and sit evenly, so the count looks centred. text-box trims the line box to the digit height where supported. */
    .count { position: relative; color: var(--pen-ink); font: 800 clamp(40px, 11vw, 56px)/1 var(--font); font-variant-numeric: tabular-nums; text-box: trim-both cap alphabetic; }
    .phase { font-weight: 800; font-size: clamp(22px, 5vw, 28px); margin: 16px 0 0; min-height: 1.4em; text-align: center; }
    .controls { display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; margin-top: 10px; }
    .controls > * { flex: none; max-width: 100%; }
    .left { font-size: 28px; color: var(--pen); }
    .done { margin-top: 20px; }
    .big { font-size: 30px; color: var(--pen); margin: 0; }
  `,
})
export class Ademhaling {
  private readonly storage = inject(Storage);
  protected readonly patterns = PATTERNS;
  protected readonly durations = DURATIONS;
  protected readonly t = { howLong: $localize`:@@pk.1.duration:Hoe lang` };
  /** With reduced motion the circle keeps one size; the text and count still guide the breath. */
  protected readonly reduceMotion = isBrowser && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  protected readonly pattern = signal(PATTERNS.find((p) => p.id === this.storage.get('adem:patroon', 'rustig')) ?? PATTERNS[0]);
  protected readonly minutes = signal(this.validMinutes(this.storage.get<unknown>('adem:minuten', 3)));
  protected readonly running = signal(false);
  protected readonly finished = signal(false);
  protected readonly sessions = signal(this.validCount(this.storage.get<unknown>('adem:sessies', 0)));

  private readonly phaseIndex = signal(0);
  private readonly phaseLeft = signal(0);
  private readonly totalLeft = signal(0);
  private timer: ReturnType<typeof setInterval> | undefined;

  protected readonly phase = computed(() => this.pattern().phases[this.phaseIndex()]);
  protected readonly count = computed(() => this.phaseLeft());
  protected readonly scale = computed(() => (this.running() ? 0.45 + this.phase().size * 0.55 : 0.75));
  protected readonly remaining = computed(() => {
    const s = Math.max(0, this.running() ? this.totalLeft() : this.minutes() * 60);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  private validMinutes(v: unknown): number {
    return typeof v === 'number' && DURATIONS.includes(v) ? v : 3;
  }
  private validCount(v: unknown): number {
    return typeof v === 'number' && v >= 0 ? Math.floor(v) : 0;
  }

  protected choose(p: Pattern): void {
    this.stop();
    this.pattern.set(p);
    this.storage.set('adem:patroon', p.id);
  }

  protected setMinutes(m: number): void {
    this.minutes.set(m);
    this.storage.set('adem:minuten', m);
  }

  protected start(): void {
    this.finished.set(false);
    this.totalLeft.set(this.minutes() * 60);
    this.phaseIndex.set(0);
    this.phaseLeft.set(this.phase().secs);
    this.running.set(true);
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 1000);
  }

  private tick(): void {
    this.totalLeft.update((v) => v - 1);
    const left = this.phaseLeft() - 1;
    if (left > 0) {
      this.phaseLeft.set(left);
      return;
    }
    const phases = this.pattern().phases;
    const next = (this.phaseIndex() + 1) % phases.length;
    // Finish only at the end of a full cycle, so the user never stops mid-breath.
    if (this.totalLeft() <= 0 && next === 0) {
      this.complete();
      return;
    }
    this.phaseIndex.set(next);
    this.phaseLeft.set(phases[next].secs);
  }

  private complete(): void {
    this.stop();
    this.finished.set(true);
    this.sessions.update((v) => v + 1);
    this.storage.set('adem:sessies', this.sessions());
  }

  protected stop(): void {
    clearInterval(this.timer);
    this.running.set(false);
    this.totalLeft.set(this.minutes() * 60);
  }
}
