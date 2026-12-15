import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { COMMON, FormExercise, orDash, shorten } from '../core/form-exercise';
import { Entry, isObject, mergeShape, newId, niceDate, today } from '../core/storage';
import { PageHead } from '../shared/page-head';
import { SavedList } from '../shared/saved-list';
import { Scale } from '../shared/scale';

interface Factor {
  naam: string;
  pct: number;
}

interface PieEntry extends Entry {
  datum: string;
  gebeurtenis: string;
  eigenVoor: number;
  factoren: Factor[];
  inzicht: string;
}

/** Slice colours: each at least 3:1 against the page in light and in dark mode, and readable as a slider accent. */
const COLORS = [
  'light-dark(#2340a8, #8ea6ff)',
  'light-dark(#1b7a55, #5cc99a)',
  'light-dark(#7a4fc9, #b99cff)',
  'light-dark(#b25600, #f0a050)',
  'light-dark(#1f7fa8, #5cc0e6)',
  'light-dark(#a3426b, #ec8db4)',
  'light-dark(#5b6683, #a3abc9)',
  'light-dark(#7f6a00, #d4bd45)',
];
const SELF = 'light-dark(#c8463e, #ff8a80)';

interface Slice {
  naam: string;
  pct: number;
  color: string;
  d: string;
}

const clampPct = (v: unknown) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(100, v)) : 0);

function blank(): PieEntry {
  return { id: newId(), created: '', datum: today(), gebeurtenis: '', eigenVoor: 80, factoren: [{ naam: '', pct: 10 }, { naam: '', pct: 10 }], inzicht: '' };
}

function normalize(raw: Record<string, unknown>, b: PieEntry): PieEntry {
  const e = mergeShape(b, raw);
  e.factoren = (Array.isArray(raw['factoren']) ? raw['factoren'] : [])
    .filter(isObject)
    .map((f) => ({ naam: typeof f['naam'] === 'string' ? f['naam'] : '', pct: clampPct(f['pct']) }));
  return e;
}

const otherTotal = (e: PieEntry) => e.factoren.reduce((a, f) => a + (+f.pct || 0), 0);
const factorName = (f: Factor, i: number) => f.naam.trim() || $localize`:@@pie.factorN:Oorzaak ${i + 1}:n:`;

@Component({
  selector: 'pp-taartpunt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, PageHead, SavedList, Scale],
  template: `
    <pp-page-head slug="taartpunt">
      <ng-container i18n="@@pie.intro">Voel je je verantwoordelijk of schuldig over iets? Vaak speelt er veel meer mee dan jijzelf. Verdeel de taart eerlijk over alle oorzaken. Jouw eigen stuk vul je pas als laatste in.</ng-container>
    </pp-page-head>

    <div class="narrow section" (input)="touch()">
      <p class="small muted status" role="status">{{ status() }}</p>

      <section class="step" aria-labelledby="pie-1">
        <span class="num" aria-hidden="true">1</span>
        <div>
          <h2 id="pie-1" i18n="@@pie.1.title">Wat is er gebeurd?</h2>
          <textarea [(ngModel)]="m.gebeurtenis" aria-labelledby="pie-1" i18n-placeholder="@@pie.1.ph" placeholder="Het project liep twee weken uit."></textarea>
          <pp-scale [label]="t.own" [low]="t.nothing" [high]="t.all" [(value)]="m.eigenVoor" />
        </div>
      </section>

      <section class="step" aria-labelledby="pie-2">
        <span class="num" aria-hidden="true">2</span>
        <div>
          <h2 id="pie-2" i18n="@@pie.2.title">Wat speelde er nog meer mee?</h2>
          <p class="q" i18n="@@pie.2.q">Denk aan andere mensen, omstandigheden, toeval, tijdsdruk en informatie die je toen niet had. Geef elke oorzaak een deel.</p>
          @for (f of m.factoren; track f; let i = $index) {
            <div class="factor">
              <input type="text" [(ngModel)]="f.naam" [attr.aria-label]="t.factor(i)" i18n-placeholder="@@pie.2.ph" placeholder="Bijvoorbeeld: de planning was te krap" />
              <div class="pct">
                <input type="range" min="0" max="100" step="5" [(ngModel)]="f.pct" [attr.aria-label]="t.share(name(f, i))" [style.accent-color]="color(i)" />
                <span class="hand" aria-hidden="true">{{ f.pct }}%</span>
                <button type="button" class="x" (click)="removeFactor(i)" [attr.aria-label]="t.remove(name(f, i))">&times;</button>
              </div>
            </div>
          }
          <button type="button" class="btn sm add" (click)="addFactor()" i18n="@@pie.2.add">+ Oorzaak toevoegen</button>
          @if (over() > 0) {
            <p class="warn" role="alert" i18n="@@pie.2.over">Samen is het {{ over() + 100 }}%. Haal ergens {{ over() }}% af.</p>
          }
        </div>
      </section>

      <section class="step" aria-labelledby="pie-3">
        <span class="num alt" aria-hidden="true">3</span>
        <div>
          <h2 id="pie-3" i18n="@@pie.3.title">Jouw eigen stuk</h2>
          <p class="q" i18n="@@pie.3.q">Wat overblijft, is jouw deel.</p>
          <div class="pie-row">
            <svg viewBox="-110 -110 220 220" class="pie" role="img" [attr.aria-label]="t.yourShare(self())">
              @for (s of slices(); track $index) {
                <path [attr.d]="s.d" [style.fill]="s.color" stroke="var(--paper)" stroke-width="2" />
              }
              @if (slices().length === 0) {
                <circle r="100" fill="var(--rule)" />
              }
            </svg>
            <ul class="legend">
              @for (s of slices(); track $index) {
                <li><span class="sw" [style.background]="s.color" aria-hidden="true"></span><span class="n">{{ s.naam }}</span><span class="hand">{{ s.pct }}%</span></li>
              }
            </ul>
          </div>
          <div class="compare">
            <div><span class="small" i18n="@@pie.3.first">Eerst dacht je</span><span class="hand big muted">{{ m.eigenVoor }}%</span></div>
            <div><span class="small" i18n="@@pie.3.after">Na verdelen</span><span class="hand big self">{{ self() }}%</span></div>
          </div>
          <label class="f mt"><ng-container i18n="@@pie.3.notice">Wat valt je op?</ng-container>
            <textarea [(ngModel)]="m.inzicht" i18n-placeholder="@@pie.3.ph" placeholder="Ik had invloed, maar lang niet op alles."></textarea>
          </label>
        </div>
      </section>

      <div class="actions">
        <button type="button" class="btn pri" (click)="save()">{{ c.save }}</button>
        <button type="button" class="btn" (click)="copy()">{{ c.copy }}</button>
        <button type="button" class="btn quiet" (click)="startNew()" i18n="@@pie.new">Nieuwe taart</button>
      </div>

      <pp-saved-list [items]="saved()" [activeId]="activeId()" (open)="open($event)" (remove)="remove($event)" />
    </div>
  `,
  styles: `
    .factor { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px 12px; align-items: center; padding: 10px 0; border-bottom: 1px dashed var(--rule); }
    .pct { display: flex; align-items: center; gap: 8px; }
    .pct input { flex: 1; }
    .pct .hand { width: 2.6em; text-align: end; font-size: 22px; color: var(--pen); }
    .x { width: 44px; height: 44px; flex: none; border: 0; background: none; color: var(--muted); font-size: 22px; cursor: pointer; border-radius: 50%; }
    .x:hover { color: var(--danger); }
    @media (max-width: 560px) { .factor { grid-template-columns: minmax(0, 1fr); } }
    .add { margin-top: 12px; }
    .warn { color: var(--danger); font-weight: 600; margin: 10px 0 0; }
    .pie-row { display: grid; grid-template-columns: minmax(160px, 240px) minmax(0, 1fr); gap: 20px; align-items: center; }
    .pie { width: 100%; height: auto; }
    @media (max-width: 520px) { .pie-row { grid-template-columns: minmax(0, 1fr); } .pie { max-width: 240px; margin: 0 auto; } }
    .legend { list-style: none; padding: 0; margin: 0; }
    .legend li { display: flex; align-items: center; gap: 10px; padding: 4px 0; }
    .sw { width: 14px; height: 14px; border-radius: 4px; flex: none; }
    .legend .n { flex: 1; }
    .legend .hand { font-size: 22px; }
    .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; }
    .compare > div { background: var(--paper); border-radius: 12px; padding: 12px 14px; display: grid; }
    .big { font-size: 46px; line-height: 1; }
    .self { color: var(--danger); }
    .mt { margin-top: 16px; }
  `,
})
export class Taartpunt extends FormExercise<PieEntry> {
  protected readonly c = COMMON;
  protected readonly t = {
    own: $localize`:@@pie.own:Voor hoeveel procent voel jij je verantwoordelijk?`,
    nothing: $localize`:@@pie.nothing:niets`,
    all: $localize`:@@pie.all:alles`,
    factor: (i: number) => $localize`:@@pie.factorLabel:Oorzaak ${i + 1}:n:`,
    share: (n: string) => $localize`:@@pie.shareLabel:Aandeel van ${n}:name:`,
    remove: (n: string) => $localize`:@@pie.removeLabel:Verwijder ${n}:name:`,
    yourShare: (p: number) => $localize`:@@pie.yourShare:Jouw deel is ${p}:pct: procent`,
  };
  protected readonly self = computed(() => {
    this.rev();
    return Math.max(0, 100 - otherTotal(this.m));
  });
  protected readonly over = computed(() => {
    this.rev();
    return Math.max(0, otherTotal(this.m) - 100);
  });
  protected readonly slices = computed<Slice[]>(() => {
    this.rev();
    const parts = this.m.factoren
      .map((f, i) => ({ naam: factorName(f, i), pct: +f.pct || 0, color: this.color(i) }))
      .filter((p) => p.pct > 0);
    if (this.self() > 0) parts.push({ naam: $localize`:@@pie.self:Ikzelf`, pct: this.self(), color: SELF });
    const total = parts.reduce((a, p) => a + p.pct, 0);
    let angle = -Math.PI / 2;
    return parts.map((p) => {
      const sweep = (p.pct / total) * Math.PI * 2;
      const d = sweep >= Math.PI * 2 - 1e-6 ? 'M0-100A100 100 0 1 1 0 100A100 100 0 1 1 0-100Z' : arc(angle, angle + sweep);
      angle += sweep;
      return { ...p, d };
    });
  });

  constructor() {
    super('taartpunt', blank, normalize);
  }

  protected name(f: Factor, i: number): string {
    return factorName(f, i);
  }
  protected color(i: number): string {
    return COLORS[i % COLORS.length];
  }

  protected titleOf(e: PieEntry) {
    return shorten(e.gebeurtenis);
  }
  protected subOf(e: PieEntry) {
    return `${niceDate(e.datum)} · ` + $localize`:@@ch.sub:van ${e.eigenVoor}:before:% naar ${Math.max(0, 100 - otherTotal(e))}:after:%`;
  }
  protected override validate(e: PieEntry) {
    return e.gebeurtenis.trim() ? null : $localize`:@@pie.validate:Beschrijf eerst wat er gebeurde`;
  }
  protected toText(e: PieEntry) {
    const fs = e.factoren.map((f, i) => (f.pct > 0 ? `- ${factorName(f, i)}: ${f.pct}%` : '')).filter(Boolean).join('\n');
    const H = {
      title: $localize`:@@pie.txt.title:TAARTPUNTTECHNIEK`,
      ev: $localize`:@@pie.txt.event:Gebeurtenis:`,
      first: $localize`:@@pie.txt.first:Eerst voelde ik me voor ${e.eigenVoor}:pct:% verantwoordelijk`,
      other: $localize`:@@pie.txt.other:Andere oorzaken:`,
      mine: $localize`:@@pie.txt.mine:Mijn deel na verdelen: ${Math.max(0, 100 - otherTotal(e))}:pct:%`,
      note: $localize`:@@pie.txt.note:Wat mij opvalt:`,
    };
    return `${H.title}, ${niceDate(e.datum)}\n\n${H.ev} ${orDash(e.gebeurtenis)}\n${H.first}\n\n${H.other}\n${fs || '-'}\n\n${H.mine}\n${H.note} ${orDash(e.inzicht)}`;
  }

  protected addFactor(): void {
    this.m.factoren = [...this.m.factoren, { naam: '', pct: 10 }];
    this.touch();
  }
  protected removeFactor(i: number): void {
    this.m.factoren = this.m.factoren.filter((_, j) => j !== i);
    this.touch();
  }
}

function arc(a0: number, a1: number): string {
  const r = 100;
  const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r;
  const x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`;
}
