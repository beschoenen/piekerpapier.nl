import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { COMMON } from '../core/form-exercise';
import { currentLocale } from '../core/i18n';
import { Entry, EntryStore, fromDateKey, isBrowser, isObject, mergeShape, newId, niceDate, scrollTop, Storage, toDateKey, today } from '../core/storage';
import { Toast } from '../core/toast';
import { PageHead } from '../shared/page-head';
import { SavedItem, SavedList } from '../shared/saved-list';

interface MoodEntry extends Entry {
  datum: string;
  cijfer: number;
  labels: string[];
  notitie: string;
}

interface Draft {
  datum: string;
  cijfer: number;
  labels: string[];
  notitie: string;
}

const LABELS: { id: string; label: string }[] = [
  { id: 'rustig', label: $localize`:@@mood.l.calm:Rustig` },
  { id: 'blij', label: $localize`:@@feel.blij:Blij` },
  { id: 'energiek', label: $localize`:@@mood.l.energetic:Energiek` },
  { id: 'moe', label: $localize`:@@mood.l.tired:Moe` },
  { id: 'gespannen', label: $localize`:@@feel.gespannen:Gespannen` },
  { id: 'somber', label: $localize`:@@feel.somber:Somber` },
  { id: 'prikkelbaar', label: $localize`:@@mood.l.irritable:Prikkelbaar` },
  { id: 'angstig', label: $localize`:@@feel.angstig:Angstig` },
  { id: 'slecht-geslapen', label: $localize`:@@mood.l.badSleep:Slecht geslapen` },
  { id: 'goed-geslapen', label: $localize`:@@mood.l.goodSleep:Goed geslapen` },
];
const LABEL = new Map(LABELS.map((l) => [l.id, l.label]));
const RANGES = [14, 30, 90];
const DRAFT_KEY = 'stemming:concept';

function normalize(raw: Record<string, unknown>): MoodEntry {
  const e = mergeShape<MoodEntry>({ id: '', created: '', datum: today(), cijfer: 0, labels: [], notitie: '' }, raw);
  e.cijfer = Math.max(0, Math.min(10, Math.round(e.cijfer)));
  e.labels = e.labels.filter((l) => typeof l === 'string' && LABEL.has(l));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.datum)) e.datum = today();
  return e;
}

/** Colours for the mood scale. The scale text on each is at least 4.5:1, and each is at least 3:1 against the page in both themes. */
function tint(n: number): string {
  if (n <= 3) return 'light-dark(#b8402f, #ff8f80)';
  if (n <= 5) return 'light-dark(#9a5408, #f2a54a)';
  if (n <= 7) return 'light-dark(#2a62b8, #86a9ff)';
  return 'light-dark(#17724f, #5fcf9a)';
}

@Component({
  selector: 'pp-stemmingsdagboek',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, PageHead, SavedList],
  template: `
    <pp-page-head slug="stemmingsdagboek">
      <ng-container i18n="@@mood.intro">Geef elke dag een cijfer voor je stemming. Na een paar weken zie je patronen, bijvoorbeeld wat je dag beter of zwaarder maakt.</ng-container>
    </pp-page-head>

    <div class="narrow section">
      <section class="card" aria-labelledby="mood-q">
        <div class="row between">
          <h2 id="mood-q" i18n="@@mood.q">Hoe was je dag?</h2>
          <label class="f date"><span class="sr" i18n="@@common.date">Datum</span><input type="date" [ngModel]="datum()" (ngModelChange)="pickDate($event)" [max]="todayKey()" /></label>
        </div>
        <div class="scale" role="group" aria-labelledby="mood-q" aria-describedby="mood-ends">
          @for (n of numbers; track n) {
            <button type="button" [attr.aria-pressed]="cijfer() === n" [style.--c]="tint(n)" (click)="setScore(n)">{{ n }}</button>
          }
        </div>
        <div class="ends small muted" id="mood-ends"><span i18n="@@mood.low">1 is heel slecht</span><span i18n="@@mood.high">10 is heel goed</span></div>

        <p class="lbl" id="mood-labels"><ng-container i18n="@@mood.labels">Wat past erbij?</ng-container> <span class="hint" i18n="@@common.optional">(mag je overslaan)</span></p>
        <div class="chips" role="group" aria-labelledby="mood-labels">
          @for (l of labels; track l.id) {
            <button type="button" class="chip" [attr.aria-pressed]="chosen().includes(l.id)" (click)="toggle(l.id)">{{ l.label }}</button>
          }
        </div>
        <label class="f mt"><span><ng-container i18n="@@mood.note">Notitie</ng-container> <span class="hint" i18n="@@mood.noteHint">Wat maakte de dag zo?</span></span>
          <textarea [ngModel]="notitie()" (ngModelChange)="notitie.set($event); keepDraft()" i18n-placeholder="@@mood.notePh" placeholder="Lekker gewandeld, maar 's avonds veel gepiekerd over werk."></textarea>
        </label>
        <div class="actions">
          <button type="button" class="btn pri" (click)="save()" [disabled]="!cijfer()">{{ c.save }}</button>
          @if (existing() && dirty()) { <span class="small muted" i18n="@@mood.overwrite">Je past de invoer van deze dag aan.</span> }
        </div>
      </section>

      <section class="section" aria-labelledby="mood-chart">
        <div class="row between">
          <h2 id="mood-chart" i18n="@@mood.chart">Verloop</h2>
          <div class="chips" role="group" [attr.aria-label]="t.period">
            @for (r of ranges; track r) {
              <button type="button" class="chip" [attr.aria-pressed]="range() === r" (click)="range.set(r)" i18n="@@mood.days">{{ r }} dagen</button>
            }
          </div>
        </div>
        @if (points().length < 2) {
          <p class="muted" i18n="@@mood.chartEmpty">Vul een paar dagen in, dan verschijnt hier je verloop.</p>
        } @else {
          <p class="hand avg" i18n="@@mood.average">Gemiddeld een {{ average() }} in de laatste {{ range() }} dagen</p>
          <div class="chart">
            <div class="yaxis small muted" aria-hidden="true"><span>10</span><span>5</span><span>1</span></div>
            <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" preserveAspectRatio="none" role="img" [attr.aria-label]="t.chartLabel(range(), average())">
              <line x1="0" [attr.x2]="W" [attr.y1]="y(5.5)" [attr.y2]="y(5.5)" stroke="var(--line)" stroke-dasharray="4 4" vector-effect="non-scaling-stroke" />
              <polyline [attr.points]="line()" fill="none" stroke="var(--pen)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
            </svg>
            <div class="dots" aria-hidden="true">
              @for (p of points(); track p.datum) {
                <span [style.left.%]="(p.x / W) * 100" [style.top.%]="(y(p.cijfer) / H) * 100" [style.background]="tint(p.cijfer)"></span>
              }
            </div>
          </div>
          <div class="xaxis small muted" aria-hidden="true"><span>{{ startLabel() }}</span><span i18n="@@mood.today">vandaag</span></div>
        }
      </section>

      <pp-saved-list [heading]="t.savedHeading" [empty]="t.savedEmpty" [items]="saved()" [activeId]="existing()?.id ?? null" (open)="openEntry($event)" (remove)="remove($event)" />
    </div>
  `,
  styles: `
    .date { width: 170px; }
    .scale { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 6px; margin-top: 16px; }
    .scale button { min-height: 52px; border-radius: 10px; border: 2px solid var(--line); background: var(--paper); color: var(--ink); font: 800 18px var(--font); cursor: pointer; padding: 0; }
    .scale button:hover { border-color: var(--c); }
    .scale button[aria-pressed=true] { background: var(--c); border-color: var(--c); color: light-dark(#fff, #0c1124); }
    @media (max-width: 480px) { .scale { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
    .ends { display: flex; justify-content: space-between; gap: 10px; margin-top: 4px; }
    .mt { margin-top: 14px; }
    .avg { font-size: 26px; color: var(--pen); margin: 6px 0 10px; }
    .chart { position: relative; display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 6px; height: 200px; }
    .yaxis { display: flex; flex-direction: column; justify-content: space-between; padding: 2px 0; }
    svg { width: 100%; height: 100%; background: var(--sheet); border-radius: 10px; }
    .dots { position: absolute; inset: 0 0 0 28px; pointer-events: none; }
    .dots span { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; border: 2px solid var(--paper); }
    .xaxis { display: flex; justify-content: space-between; margin: 6px 0 0 28px; }
  `,
})
export class Stemmingsdagboek {
  private readonly toast = inject(Toast);
  private readonly storage = inject(Storage);
  private readonly store = new EntryStore<MoodEntry>(this.storage, 'stemming', normalize);
  protected readonly c = COMMON;
  protected readonly t = {
    period: $localize`:@@mood.period:Periode`,
    savedHeading: $localize`:@@mood.savedHeading:Eerdere dagen`,
    savedEmpty: $localize`:@@mood.savedEmpty:Nog geen dagen ingevuld.`,
    chartLabel: (days: number, avg: string) => $localize`:@@mood.chartLabel:Stemming over ${days}:days: dagen, gemiddeld ${avg}:avg:`,
  };
  protected readonly numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  protected readonly labels = LABELS;
  protected readonly ranges = RANGES;
  protected readonly tint = tint;
  protected readonly W = 600;
  protected readonly H = 200;

  /** Today, refreshed when the tab becomes visible again (for example after midnight). */
  protected readonly todayKey = signal(today());
  protected readonly datum = signal(today());
  protected readonly cijfer = signal(0);
  protected readonly chosen = signal<string[]>([]);
  protected readonly notitie = signal('');
  protected readonly range = signal(30);

  protected readonly existing = computed(() => this.store.items().find((e) => e.datum === this.datum()));
  protected readonly dirty = computed(() => {
    const e = this.existing();
    return !!e && (e.cijfer !== this.cijfer() || e.notitie !== this.notitie() || e.labels.join() !== this.chosen().join());
  });

  protected readonly saved = computed<SavedItem[]>(() =>
    [...this.store.items()]
      .sort((a, b) => b.datum.localeCompare(a.datum))
      .map((e) => ({ id: e.id, title: `${e.cijfer}/10 · ${niceDate(e.datum)}`, sub: [e.labels.map((l) => LABEL.get(l) ?? l).join(', '), e.notitie].filter(Boolean).join(' · ') })),
  );

  protected readonly points = computed(() => {
    const days = this.range();
    const end = fromDateKey(this.todayKey());
    const start = new Date(end);
    start.setDate(start.getDate() - (days - 1));
    const startKey = toDateKey(start);
    return this.store
      .items()
      .filter((e) => e.datum >= startKey && e.datum <= this.todayKey())
      .sort((a, b) => a.datum.localeCompare(b.datum))
      .map((e) => {
        const idx = Math.round((fromDateKey(e.datum).getTime() - start.getTime()) / 86400000);
        return { datum: e.datum, cijfer: e.cijfer, x: 16 + (idx / (days - 1)) * (this.W - 32) };
      });
  });
  protected readonly line = computed(() => this.points().map((p) => `${p.x.toFixed(1)},${this.y(p.cijfer).toFixed(1)}`).join(' '));
  protected readonly average = computed(() => {
    const p = this.points();
    if (!p.length) return '-';
    const avg = p.reduce((a, x) => a + x.cijfer, 0) / p.length;
    return new Intl.NumberFormat(currentLocale().code, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(avg);
  });
  protected readonly startLabel = computed(() => {
    const d = fromDateKey(this.todayKey());
    d.setDate(d.getDate() - (this.range() - 1));
    return new Intl.DateTimeFormat(currentLocale().code, { day: 'numeric', month: 'short' }).format(d);
  });

  constructor() {
    const draft = this.storage.get<unknown>(DRAFT_KEY, null);
    if (isObject(draft) && typeof draft['datum'] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(draft['datum'])) {
      const d = normalize({ ...draft, id: 'draft' });
      this.datum.set(d.datum);
      this.cijfer.set(d.cijfer);
      this.chosen.set(d.labels);
      this.notitie.set(d.notitie);
    } else {
      this.loadDay(this.datum());
    }
    if (isBrowser) {
      const onVisible = () => this.todayKey.set(today());
      document.addEventListener('visibilitychange', onVisible);
      inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', onVisible));
    }
  }

  protected y(v: number): number {
    return 12 + ((10 - v) / 9) * (this.H - 24);
  }

  protected keepDraft(): void {
    const d: Draft = { datum: this.datum(), cijfer: this.cijfer(), labels: this.chosen(), notitie: this.notitie() };
    this.storage.set(DRAFT_KEY, d);
  }

  protected setScore(n: number): void {
    this.cijfer.set(n);
    this.keepDraft();
  }

  protected pickDate(d: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    this.datum.set(d);
    this.loadDay(d);
    this.storage.remove(DRAFT_KEY);
  }

  private loadDay(d: string): void {
    const e = this.store.items().find((x) => x.datum === d);
    this.cijfer.set(e?.cijfer ?? 0);
    this.chosen.set(e ? [...e.labels] : []);
    this.notitie.set(e?.notitie ?? '');
  }

  protected openEntry(id: string): void {
    const e = this.store.find(id);
    if (!e) return;
    this.pickDate(e.datum);
    scrollTop();
  }

  protected toggle(id: string): void {
    this.chosen.update((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
    this.keepDraft();
  }

  protected remove(id: string): void {
    this.store.remove(id);
    this.toast.show(COMMON.removed);
  }

  protected save(): void {
    const prev = this.existing();
    const ok = this.store.upsert({
      id: prev?.id ?? newId(),
      created: prev?.created ?? new Date().toISOString(),
      datum: this.datum(),
      cijfer: this.cijfer(),
      labels: this.chosen(),
      notitie: this.notitie().trim(),
    });
    if (ok) this.storage.remove(DRAFT_KEY);
    this.toast.show(ok ? COMMON.saved : COMMON.saveFailed);
  }
}
