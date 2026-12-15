import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { COMMON } from '../core/form-exercise';
import { Entry, EntryStore, isObject, mergeShape, newId, niceDate, scrollTop, Storage, today } from '../core/storage';
import { copyText, Toast } from '../core/toast';
import { PageHead } from '../shared/page-head';

interface Good {
  wat: string;
  waarom: string;
}

interface GoodEntry extends Entry {
  datum: string;
  dingen: Good[];
}

const DRAFT_KEY = 'drie-goede-dingen:concept';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function goods(raw: unknown): Good[] {
  const list = (Array.isArray(raw) ? raw : []).filter(isObject).map((g) => ({
    wat: typeof g['wat'] === 'string' ? g['wat'] : '',
    waarom: typeof g['waarom'] === 'string' ? g['waarom'] : '',
  }));
  while (list.length < 3) list.push({ wat: '', waarom: '' });
  return list.slice(0, 3);
}

function normalize(raw: Record<string, unknown>): GoodEntry {
  const e = mergeShape<GoodEntry>({ id: '', created: '', datum: today(), dingen: [] }, raw);
  e.dingen = goods(raw['dingen']);
  if (!DATE.test(e.datum)) e.datum = today();
  return e;
}

@Component({
  selector: 'pp-drie-goede-dingen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, PageHead],
  template: `
    <pp-page-head slug="drie-goede-dingen">
      <ng-container i18n="@@good.intro">Je hoofd onthoudt vanzelf wat er misging. Wat goed ging, moet je bewust opmerken. Schrijf elke avond drie dingen op, groot of klein, en waarom ze gebeurden.</ng-container>
    </pp-page-head>

    <div class="narrow section" (input)="keepDraft()">
      <div class="row between top">
        <label class="f date"><ng-container i18n="@@common.date">Datum</ng-container><input type="date" [ngModel]="datum()" (ngModelChange)="pickDate($event)" [max]="todayKey" (input)="$event.stopPropagation()" /></label>
        <span class="hand total" i18n="@@good.total">{days(), plural, =1 {1 dag ingevuld} other {{{days()}} dagen ingevuld}}</span>
      </div>

      @for (g of form; track $index; let i = $index) {
        <section class="step" [attr.aria-labelledby]="'good-' + i">
          <span class="num" aria-hidden="true">{{ i + 1 }}</span>
          <div>
            <h2 class="sr" [id]="'good-' + i" i18n="@@good.itemN">Goed ding {{ i + 1 }}</h2>
            <div class="grid2">
              <label class="f"><ng-container i18n="@@good.what">Wat ging er goed?</ng-container>
                <input type="text" [(ngModel)]="g.wat" [placeholder]="examples[i][0]" />
              </label>
              <label class="f"><span><ng-container i18n="@@good.why">Waarom gebeurde dit?</ng-container> <span class="hint" i18n="@@good.whyHint">Wat was jouw rol?</span></span>
                <input type="text" [(ngModel)]="g.waarom" [placeholder]="examples[i][1]" />
              </label>
            </div>
          </div>
        </section>
      }

      <div class="actions">
        <button type="button" class="btn pri" (click)="save()">{{ c.save }}</button>
      </div>

      <section class="section" aria-labelledby="good-history">
        <h2 id="good-history" i18n="@@good.history">Terugblik</h2>
        @if (history().length === 0) {
          <p class="muted" i18n="@@good.empty">Sla je eerste dag op, dan staat hij hier.</p>
        }
        <div class="notes">
          @for (e of history(); track e.id) {
            <article class="note ruled">
              <header class="row between">
                <h3>{{ nice(e.datum) }}</h3>
                <span class="row">
                  <button type="button" class="link" (click)="edit(e.datum)" i18n="@@good.edit">Bewerken</button>
                  <button type="button" class="link" (click)="copy(e)" i18n="@@good.copy">Kopieer</button>
                </span>
              </header>
              <ol>
                @for (g of e.dingen; track $index) {
                  @if (g.wat) {
                    <li class="hand">{{ g.wat }}@if (g.waarom) {<span class="why"> {{ t.because }} {{ g.waarom }}</span>}</li>
                  }
                }
              </ol>
            </article>
          }
        </div>
      </section>
    </div>
  `,
  styles: `
    .top { margin-bottom: 14px; align-items: end; }
    .date { width: 180px; }
    .total { font-size: 26px; color: var(--pen); flex: none; }
    .notes { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 14px; margin-top: 12px; }
    .note { position: relative; padding: 10px 14px 16px 52px; border-radius: 8px; box-shadow: 0 6px 18px rgb(20 30 80 / .12); }
    .note::before { content: ''; position: absolute; top: 0; bottom: 0; left: 38px; width: 2px; background: var(--margin); }
    .note h3 { font-size: 16px; line-height: 32px; }
    ol { margin: 0; padding-left: 18px; }
    li { font-size: 23px; line-height: 32px; color: var(--pen); overflow-wrap: anywhere; }
    .why { color: var(--muted); font-size: 20px; }
    .link { border: 0; background: none; color: var(--pen); font: 600 14px var(--font); cursor: pointer; min-height: 44px; padding: 0 6px; }
  `,
})
export class DrieGoedeDingen {
  private readonly toast = inject(Toast);
  private readonly storage = inject(Storage);
  private readonly store = new EntryStore<GoodEntry>(this.storage, 'drie-goede-dingen', normalize);
  protected readonly c = COMMON;
  protected readonly t = { because: $localize`:@@good.because:omdat` };
  protected readonly todayKey = today();
  protected readonly datum = signal(today());
  protected form: Good[] = goods([]);
  protected readonly examples = [
    [$localize`:@@good.ex1:Een fijn gesprek met mijn buurvrouw`, $localize`:@@good.ex1why:ik bleef even staan om te praten`],
    [$localize`:@@good.ex2:Mijn mail eindelijk verstuurd`, $localize`:@@good.ex2why:ik heb het in kleine stukjes gedaan`],
    [$localize`:@@good.ex3:Zon op mijn gezicht in de pauze`, $localize`:@@good.ex3why:ik ben naar buiten gegaan`],
  ];

  protected readonly history = computed(() => [...this.store.items()].sort((a, b) => b.datum.localeCompare(a.datum)));
  protected readonly days = computed(() => this.store.items().length);

  constructor() {
    const draft = this.storage.get<unknown>(DRAFT_KEY, null);
    if (isObject(draft) && typeof draft['datum'] === 'string' && DATE.test(draft['datum'])) {
      this.datum.set(draft['datum']);
      this.form = goods(draft['dingen']);
    } else {
      this.loadDay(this.datum());
    }
  }

  protected nice(d: string): string {
    return niceDate(d);
  }

  protected keepDraft(): void {
    this.storage.set(DRAFT_KEY, { datum: this.datum(), dingen: this.form });
  }

  protected pickDate(d: string): void {
    if (!DATE.test(d)) return;
    this.datum.set(d);
    this.loadDay(d);
    this.storage.remove(DRAFT_KEY);
  }

  protected edit(d: string): void {
    this.pickDate(d);
    scrollTop();
  }

  private loadDay(d: string): void {
    const e = this.store.items().find((x) => x.datum === d);
    this.form = e ? e.dingen.map((g) => ({ ...g })) : goods([]);
  }

  protected save(): void {
    if (!this.form.some((g) => g.wat.trim())) {
      this.toast.show($localize`:@@good.needOne:Schrijf minstens één ding op`);
      return;
    }
    const prev = this.store.items().find((x) => x.datum === this.datum());
    const ok = this.store.upsert({
      id: prev?.id ?? newId(),
      created: prev?.created ?? new Date().toISOString(),
      datum: this.datum(),
      dingen: this.form.map((g) => ({ wat: g.wat.trim(), waarom: g.waarom.trim() })),
    });
    if (ok) this.storage.remove(DRAFT_KEY);
    this.toast.show(ok ? COMMON.saved : COMMON.saveFailed);
  }

  protected async copy(e: GoodEntry): Promise<void> {
    const lines = e.dingen.filter((g) => g.wat).map((g, i) => `${i + 1}. ${g.wat}${g.waarom ? ` (${this.t.because} ${g.waarom})` : ''}`);
    const ok = await copyText(`${$localize`:@@good.txt.title:DRIE GOEDE DINGEN`}, ${niceDate(e.datum)}\n\n${lines.join('\n')}`);
    this.toast.show(ok ? COMMON.copied : COMMON.copyFailed);
  }
}
