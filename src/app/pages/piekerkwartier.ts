import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EntryStore, isObject, newId, Storage } from '../core/storage';
import { Toast } from '../core/toast';
import { normalizeWorry, Outcome, Worry, WORRY_KEY } from '../core/worries';
import { PageHead } from '../shared/page-head';

interface Settings {
  tijd: string;
  duur: number;
}

const DURATIONS = [10, 15, 20, 30];
const DEFAULTS: Settings = { tijd: '19:00', duur: 15 };
const SETTINGS_KEY = 'piekerkwartier:instellingen';

const OUTCOME_LABEL: Record<Outcome, string> = {
  actie: $localize`:@@pk.outcome.action:Ik doe er iets mee`,
  los: $localize`:@@pk.outcome.letGo:Ik laat het los`,
  weg: $localize`:@@pk.outcome.gone:Niet meer belangrijk`,
};

function loadSettings(raw: unknown): Settings {
  const s = isObject(raw) ? raw : {};
  const tijd = typeof s['tijd'] === 'string' && /^\d{2}:\d{2}$/.test(s['tijd']) ? s['tijd'] : DEFAULTS.tijd;
  const duur = typeof s['duur'] === 'number' && DURATIONS.includes(s['duur']) ? s['duur'] : DEFAULTS.duur;
  return { tijd, duur };
}

@Component({
  selector: 'pp-piekerkwartier',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, PageHead],
  template: `
    <pp-page-head slug="piekerkwartier">
      <ng-container i18n="@@pk.intro">Piekeren mag, maar niet de hele dag. Schrijf een zorg op zodra hij opkomt en zet hem in de parkeerlijst. Op je vaste piekermoment kijk je er bewust naar. Buiten dat moment hoef je er niets mee.</ng-container>
    </pp-page-head>

    <div class="narrow section stack">
      <section class="step" aria-labelledby="pk-1">
        <span class="num" aria-hidden="true">1</span>
        <div>
          <h2 id="pk-1" i18n="@@pk.1.title">Kies je piekermoment</h2>
          <p class="q" i18n="@@pk.1.q">Elke dag op dezelfde tijd en plek. Liever niet vlak voor het slapengaan.</p>
          <div class="row">
            <label class="f time"><ng-container i18n="@@pk.1.time">Tijd</ng-container><input type="time" [ngModel]="settings().tijd" (ngModelChange)="setTime($event)" /></label>
            <div>
              <span class="lbl" id="pk-dur" i18n="@@pk.1.duration">Hoe lang</span>
              <div class="chips" role="group" aria-labelledby="pk-dur">
                @for (d of durations; track d) {
                  <button type="button" class="chip" [attr.aria-pressed]="settings().duur === d" (click)="setDuration(d)" i18n="@@common.minutes">{{ d }} min</button>
                }
              </div>
            </div>
          </div>
          <p class="hand plan" i18n="@@pk.1.plan">Elke dag om {{ settings().tijd }}, {{ settings().duur }} minuten</p>
        </div>
      </section>

      <section class="step" aria-labelledby="pk-2">
        <span class="num" aria-hidden="true">2</span>
        <div>
          <h2 id="pk-2" i18n="@@pk.2.title">Parkeer je zorgen</h2>
          <p class="q" id="pk-2q" i18n="@@pk.2.q">Komt er overdag een zorg op? Schrijf hem kort op en zeg tegen jezelf: daar kijk ik straks naar.</p>
          <div class="add">
            <input type="text" [(ngModel)]="draft" aria-labelledby="pk-2" aria-describedby="pk-2q" i18n-placeholder="@@pk.2.ph" placeholder="Wat als ik de deadline niet haal?" (keydown.enter)="park()" />
            <button type="button" class="btn pri" (click)="park()" i18n="@@pk.2.park">Parkeren</button>
          </div>
        </div>
      </section>

      <section class="step" aria-labelledby="pk-3">
        <span class="num" aria-hidden="true">3</span>
        <div>
          <h2 id="pk-3" i18n="@@pk.3.title">Je piekerkwartier</h2>
          <p class="q" i18n="@@pk.3.q">Zet de timer aan en loop de lijst door. Kies per zorg wat je ermee doet. Stopt de timer? Dan stop jij ook.</p>

          <div class="timer" [class.done]="left() === 0">
            <div class="clock hand" role="timer" [attr.aria-label]="clock()">{{ clock() }}</div>
            <div class="bar" aria-hidden="true"><span [style.width.%]="progress()"></span></div>
            <div class="row">
              @if (!running()) {
                <button type="button" class="btn pri" (click)="start()">
                  @if (left() < total() && left() > 0) { <ng-container i18n="@@pk.3.resume">Verder</ng-container> } @else { <ng-container i18n="@@common.start">Start</ng-container> }
                </button>
              } @else {
                <button type="button" class="btn pri" (click)="pause()" i18n="@@pk.3.pause">Pauze</button>
              }
              <button type="button" class="btn quiet" (click)="reset()" i18n="@@pk.3.reset">Opnieuw</button>
            </div>
            <div role="status">
              @if (left() === 0) {
                <p class="end" i18n="@@pk.3.end">Je piekertijd zit erop. Leg het papier weg en doe iets anders, bijvoorbeeld <a routerLink="/ademhaling">een ademhalingsoefening</a>.</p>
              }
            </div>
          </div>

          @if (open().length === 0) {
            <p class="muted empty" i18n="@@pk.3.empty">Je parkeerlijst is leeg.</p>
          } @else {
            <ul class="worries">
              @for (w of open(); track w.id) {
                <li>
                  <p class="hand w">{{ w.tekst }}</p>
                  @if (acting() === w.id) {
                    <div class="add">
                      <input type="text" [(ngModel)]="actionDraft" [attr.aria-label]="t.action" i18n-placeholder="@@pk.3.actionPh" placeholder="Wat ga je doen, en wanneer?" (keydown.enter)="handle(w, 'actie')" />
                      <button type="button" class="btn sm pri" (click)="handle(w, 'actie')">{{ t.save }}</button>
                      <button type="button" class="btn sm quiet" (click)="acting.set(null)" i18n="@@common.cancel">Annuleren</button>
                    </div>
                  } @else {
                    <div class="row">
                      <button type="button" class="btn sm" (click)="startAction(w.id)">{{ labels.actie }}</button>
                      <button type="button" class="btn sm" (click)="handle(w, 'los')">{{ labels.los }}</button>
                      <button type="button" class="btn sm quiet" (click)="handle(w, 'weg')">{{ labels.weg }}</button>
                    </div>
                  }
                </li>
              }
            </ul>
          }
        </div>
      </section>

      @if (done().length) {
        <details class="card">
          <summary><strong i18n="@@pk.done">Afgehandeld</strong> <span class="muted">({{ done().length }})</span></summary>
          <ul class="done">
            @for (w of done(); track w.id) {
              <li>
                <s class="muted">{{ w.tekst }}</s>
                <span class="small"><span class="pill">{{ label(w.outcome) }}</span> {{ w.actie }}</span>
              </li>
            }
          </ul>
          <button type="button" class="btn sm danger" [class.sure]="confirmClear()" (click)="clearDone()">
            @if (confirmClear()) { <ng-container i18n="@@saved.sure">Zeker weten?</ng-container> } @else { <ng-container i18n="@@pk.clear">Lijst leegmaken</ng-container> }
          </button>
        </details>
      }
    </div>
  `,
  styles: `
    .time { width: 150px; }
    .lbl { margin-top: 0; }
    .plan { color: var(--pen); font-size: 24px; margin: 12px 0 0; }
    .add { display: flex; gap: 8px; flex-wrap: wrap; }
    .add input { flex: 1 1 220px; }
    .timer { background: var(--paper); border-radius: 12px; padding: 18px; margin-bottom: 14px; text-align: center; }
    .timer .row { justify-content: center; }
    .clock { font-size: clamp(64px, 16vw, 96px); line-height: 1; color: var(--pen); }
    .done .clock { color: var(--danger); }
    .bar { height: 8px; border-radius: 4px; background: var(--rule); margin: 12px 0 16px; overflow: hidden; }
    .bar span { display: block; height: 100%; background: var(--pen); transition: width 1s linear; }
    .end { margin: 14px 0 0; }
    .empty { margin: 0; }
    .worries { list-style: none; padding: 0; margin: 0; }
    .worries li { padding: 12px 0; border-top: 1px solid var(--rule); }
    .w { font-size: 25px; line-height: 1.2; margin: 0 0 8px; color: var(--ink); overflow-wrap: anywhere; }
    summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; gap: 6px; }
    .done { list-style: none; padding: 0; margin: 8px 0 14px; }
    .done li { display: grid; gap: 2px; padding: 8px 0; border-top: 1px dashed var(--rule); }
    .pill { background: var(--marker); color: var(--marker-ink); padding: 1px 8px; border-radius: 999px; margin-right: 4px; }
  `,
})
export class Piekerkwartier {
  private readonly storage = inject(Storage);
  private readonly toast = inject(Toast);
  private readonly store = new EntryStore<Worry>(this.storage, WORRY_KEY, normalizeWorry);
  protected readonly durations = DURATIONS;
  protected readonly labels = OUTCOME_LABEL;
  protected readonly t = {
    action: $localize`:@@pk.actionLabel:Wat ga je doen?`,
    save: $localize`:@@common.save:Opslaan`,
  };
  protected readonly settings = signal<Settings>(loadSettings(this.storage.get<unknown>(SETTINGS_KEY, null)));
  /** Oldest first, so the list reads in the order the worries came up. */
  protected readonly open = computed(() => this.store.items().filter((w) => !w.outcome).reverse());
  protected readonly done = computed(() => this.store.items().filter((w) => w.outcome));
  protected draft = '';
  protected actionDraft = '';
  protected readonly acting = signal<string | null>(null);
  protected readonly confirmClear = signal(false);

  protected readonly total = computed(() => this.settings().duur * 60);
  protected readonly left = signal(this.settings().duur * 60);
  protected readonly running = signal(false);
  protected readonly clock = computed(() => {
    const s = this.left();
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });
  protected readonly progress = computed(() => 100 - (this.left() / this.total()) * 100);
  private timer: ReturnType<typeof setInterval> | undefined;
  private endAt = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  protected label(o?: Outcome): string {
    return o ? OUTCOME_LABEL[o] : '';
  }

  private saveSettings(s: Settings): void {
    this.settings.set(s);
    this.storage.set(SETTINGS_KEY, s);
  }

  protected setTime(t: string): void {
    if (/^\d{2}:\d{2}$/.test(t)) this.saveSettings({ ...this.settings(), tijd: t });
  }

  protected setDuration(d: number): void {
    this.saveSettings({ ...this.settings(), duur: d });
    this.reset();
  }

  protected park(): void {
    const t = this.draft.trim();
    if (!t) return;
    this.store.upsert({ id: newId(), created: new Date().toISOString(), tekst: t });
    this.draft = '';
    this.toast.show($localize`:@@pk.parked:Geparkeerd. Je kijkt er straks naar.`);
  }

  protected startAction(id: string): void {
    this.actionDraft = '';
    this.acting.set(id);
  }

  protected handle(w: Worry, outcome: Outcome): void {
    if (outcome === 'actie' && !this.actionDraft.trim()) {
      this.toast.show($localize`:@@pk.needAction:Schrijf kort op wat je gaat doen`);
      return;
    }
    const actie = outcome === 'actie' ? this.actionDraft.trim() : '';
    this.store.upsert({ ...w, outcome, actie, handled: new Date().toISOString() });
    this.acting.set(null);
    this.actionDraft = '';
  }

  protected clearDone(): void {
    if (!this.confirmClear()) {
      this.confirmClear.set(true);
      return;
    }
    for (const w of this.done()) this.store.remove(w.id);
    this.confirmClear.set(false);
  }

  protected start(): void {
    if (this.left() === 0) this.left.set(this.total());
    // Count down against the clock, so a slow or hidden tab stays accurate.
    this.endAt = Date.now() + this.left() * 1000;
    this.running.set(true);
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      const v = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
      this.left.set(v);
      if (v === 0) this.pause();
    }, 250);
  }

  protected pause(): void {
    clearInterval(this.timer);
    this.running.set(false);
  }

  protected reset(): void {
    this.pause();
    this.left.set(this.total());
  }
}
