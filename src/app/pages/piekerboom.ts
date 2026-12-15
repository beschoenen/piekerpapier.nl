import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { shorten } from '../core/form-exercise';
import { Entry, EntryStore, mergeShape, newId, niceDate, Storage, today } from '../core/storage';
import { Toast } from '../core/toast';
import { normalizeWorry, Worry, WORRY_KEY } from '../core/worries';
import { PageHead } from '../shared/page-head';
import { SavedList, SavedItem } from '../shared/saved-list';

type Step = 'zorg' | 'invloed' | 'nu' | 'doen' | 'plannen' | 'los' | 'klaar';
type Result = 'nu' | 'plan' | 'los';

interface TreeEntry extends Entry {
  datum: string;
  zorg: string;
  uitkomst: Result;
  actie: string;
  wanneer: string;
}

const RESULT: Record<Result, string> = {
  nu: $localize`:@@tree.result.now:Nu aangepakt`,
  plan: $localize`:@@tree.result.plan:Ingepland`,
  los: $localize`:@@tree.result.letGo:Losgelaten`,
};

function normalize(raw: Record<string, unknown>): TreeEntry {
  const e = mergeShape<TreeEntry>({ id: '', created: '', datum: '', zorg: '', uitkomst: 'los', actie: '', wanneer: '' }, raw);
  if (!(e.uitkomst in RESULT)) e.uitkomst = 'los';
  return e;
}

@Component({
  selector: 'pp-piekerboom',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, PageHead, SavedList],
  template: `
    <pp-page-head slug="piekerboom">
      <ng-container i18n="@@tree.intro">Een zorg die rondjes draait, heeft vaak een richting nodig. Volg de takken van de boom. Je komt uit bij een plan, of bij loslaten.</ng-container>
    </pp-page-head>

    <div class="narrow section">
      @if (trail().length) {
        <ol class="path" [attr.aria-label]="t.route">
          @for (p of trail(); track $index) {
            <li><span class="q">{{ p.q }}</span> <span class="hand a">{{ p.a }}</span></li>
          }
        </ol>
      }

      <div class="node card">
        @switch (step()) {
          @case ('zorg') {
            <h2 #heading tabindex="-1" id="tree-q" i18n="@@tree.worry.title">Waar maak je je zorgen over?</h2>
            <p class="muted" id="tree-hint" i18n="@@tree.worry.hint">Schrijf de zorg in één zin op.</p>
            <textarea [(ngModel)]="zorg" aria-labelledby="tree-q" aria-describedby="tree-hint" i18n-placeholder="@@tree.worry.ph" placeholder="Ik ben bang dat ik de huur volgende maand niet kan betalen."></textarea>
            <div class="actions"><button type="button" class="btn pri" (click)="go('invloed')" [disabled]="!zorg.trim()" i18n="@@common.next">Verder</button></div>
          }
          @case ('invloed') {
            <h2 #heading tabindex="-1" i18n="@@tree.influence.title">Kun je hier iets aan doen?</h2>
            <p class="muted" i18n="@@tree.influence.hint">Ook een kleine stap telt, zoals iets uitzoeken, iemand bellen of om hulp vragen.</p>
            <div class="choices">
              <button type="button" class="btn pri" (click)="answer(t.qInfluence, t.yes, 'nu')">{{ t.yes }}</button>
              <button type="button" class="btn" (click)="answer(t.qInfluence, t.no, 'los')">{{ t.no }}</button>
            </div>
          }
          @case ('nu') {
            <h2 #heading tabindex="-1" i18n="@@tree.now.title">Kun je er nu meteen iets aan doen?</h2>
            <div class="choices">
              <button type="button" class="btn pri" (click)="answer(t.qNow, t.yesNow, 'doen')">{{ t.yesNow }}</button>
              <button type="button" class="btn" (click)="answer(t.qNow, t.later, 'plannen')">{{ t.later }}</button>
            </div>
          }
          @case ('doen') {
            <h2 #heading tabindex="-1" id="tree-do" i18n="@@tree.do.title">Wat ga je doen?</h2>
            <p class="muted" i18n="@@tree.do.hint">Maak de stap zo klein en concreet dat je hem nu kunt zetten.</p>
            <input type="text" [(ngModel)]="actie" aria-labelledby="tree-do" i18n-placeholder="@@tree.do.ph" placeholder="Mijn budgetoverzicht openen en de vaste lasten optellen." />
            <div class="actions"><button type="button" class="btn pri" [disabled]="!actie.trim()" (click)="finish('nu')" i18n="@@tree.do.done">Doe het, en laat de zorg daarna los</button></div>
          }
          @case ('plannen') {
            <h2 #heading tabindex="-1" i18n="@@tree.plan.title">Plan het in</h2>
            <p class="muted" i18n="@@tree.plan.hint">Wat ga je doen, en wanneer? Zet het daarna in je agenda.</p>
            <div class="grid2">
              <label class="f"><ng-container i18n="@@tree.plan.what">Wat</ng-container><input type="text" [(ngModel)]="actie" i18n-placeholder="@@tree.plan.whatPh" placeholder="De woningcorporatie bellen over een regeling." /></label>
              <label class="f"><ng-container i18n="@@tree.plan.when">Wanneer</ng-container><input type="text" [(ngModel)]="wanneer" i18n-placeholder="@@tree.plan.whenPh" placeholder="Maandag om 10:00" /></label>
            </div>
            <div class="actions"><button type="button" class="btn pri" [disabled]="!actie.trim()" (click)="finish('plan')" i18n="@@tree.plan.done">Ingepland, ik laat het nu los</button></div>
          }
          @case ('los') {
            <h2 #heading tabindex="-1" i18n="@@tree.letGo.title">Laat de zorg los</h2>
            <p i18n="@@tree.letGo.text">Je kunt hier op dit moment niets aan veranderen. Nog langer erover nadenken lost het niet op. Richt je aandacht bewust op iets anders.</p>
            <div class="row">
              <a routerLink="/ademhaling" class="btn" i18n="@@ex.adem.title">Ademhaling</a>
              <a routerLink="/5-4-3-2-1" class="btn">5-4-3-2-1</a>
              <button type="button" class="btn" (click)="park()" [disabled]="parked()">
                @if (parked()) { <ng-container i18n="@@tree.parked">In je parkeerlijst gezet</ng-container> } @else { <ng-container i18n="@@tree.park">Parkeer voor mijn piekerkwartier</ng-container> }
              </button>
            </div>
            <div class="actions"><button type="button" class="btn pri" (click)="finish('los')" i18n="@@tree.letGo.done">Klaar</button></div>
          }
          @case ('klaar') {
            <h2 #heading tabindex="-1" i18n="@@tree.done.title">Goed gedaan</h2>
            <p i18n="@@tree.done.text">Je hebt de zorg een richting gegeven: <span class="mark">{{ resultLabel() }}</span>.</p>
            <div class="actions"><button type="button" class="btn pri" (click)="restart()" i18n="@@tree.done.again">Nieuwe zorg</button></div>
          }
        }
        @if (step() !== 'zorg' && step() !== 'klaar') {
          <button type="button" class="back" (click)="back()" i18n="@@common.back">&larr; Terug</button>
        }
      </div>

      <pp-saved-list [heading]="t.savedHeading" [empty]="t.savedEmpty" [items]="saved()" [openable]="false" (remove)="remove($event)" />
    </div>
  `,
  styles: `
    .path { list-style: none; margin: 0 0 6px 22px; padding: 0 0 0 20px; border-left: 3px solid var(--pen); }
    .path li { position: relative; padding: 0 0 14px; }
    .path li::before { content: ''; position: absolute; left: -29px; top: 6px; width: 15px; height: 15px; border-radius: 50%; background: var(--paper); border: 3px solid var(--pen); }
    .path .q { color: var(--muted); font-size: 15px; }
    .path .a { color: var(--pen); font-size: 24px; display: block; line-height: 1.15; overflow-wrap: anywhere; }
    .node { position: relative; padding: 22px; border: 2px solid var(--pen); }
    .node h2 { margin-bottom: 8px; }
    .choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 16px; max-width: 420px; }
    .choices .btn { min-height: 56px; font-size: 18px; }
    .back { margin-top: 14px; border: 0; background: none; color: var(--pen); font: 600 15px var(--font); cursor: pointer; min-height: 44px; padding: 0 4px; }
    textarea, input { margin-top: 6px; }
  `,
})
export class Piekerboom {
  private readonly storage = inject(Storage);
  private readonly toast = inject(Toast);
  private readonly injector = inject(Injector);
  private readonly store = new EntryStore<TreeEntry>(this.storage, 'piekerboom', normalize);
  private readonly worries = new EntryStore<Worry>(this.storage, WORRY_KEY, normalizeWorry);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly t = {
    route: $localize`:@@tree.route:Je route door de boom`,
    yourWorry: $localize`:@@tree.yourWorry:Je zorg`,
    qInfluence: $localize`:@@tree.qInfluence:Kun je er iets aan doen?`,
    qNow: $localize`:@@tree.qNow:Kun je het nu doen?`,
    yes: $localize`:@@exp.yes:Ja`,
    no: $localize`:@@exp.no:Nee`,
    yesNow: $localize`:@@tree.yesNow:Ja, nu`,
    later: $localize`:@@tree.later:Nee, later`,
    savedHeading: $localize`:@@tree.savedHeading:Eerdere zorgen`,
    savedEmpty: $localize`:@@tree.savedEmpty:Nog geen zorgen door de boom gehaald.`,
  };

  protected readonly step = signal<Step>('zorg');
  protected readonly trail = signal<{ q: string; a: string; from: Step }[]>([]);
  protected readonly result = signal<Result | null>(null);
  protected readonly parked = signal(false);
  protected zorg = '';
  protected actie = '';
  protected wanneer = '';

  protected readonly resultLabel = computed(() => {
    const r = this.result();
    return r ? RESULT[r].toLowerCase() : '';
  });

  protected readonly saved = computed<SavedItem[]>(() =>
    this.store.items().map((e) => ({
      id: e.id,
      title: shorten(e.zorg),
      sub: `${niceDate(e.datum)} · ${RESULT[e.uitkomst]}${e.actie ? ': ' + shorten(e.actie, 50) : ''}${e.wanneer ? ' (' + e.wanneer + ')' : ''}`,
    })),
  );

  /** Move to a step and put keyboard and screen reader focus on its question. */
  private setStep(s: Step): void {
    this.step.set(s);
    afterNextRender(() => this.heading()?.nativeElement.focus(), { injector: this.injector });
  }

  protected go(next: Step): void {
    if (this.step() === 'zorg') this.trail.set([{ q: this.t.yourWorry, a: shorten(this.zorg, 90), from: 'zorg' }]);
    this.setStep(next);
  }

  protected answer(q: string, a: string, next: Step): void {
    this.trail.update((t) => [...t, { q, a, from: this.step() }]);
    this.setStep(next);
  }

  protected back(): void {
    const t = this.trail();
    const last = t[t.length - 1];
    if (!last) return;
    this.trail.set(t.slice(0, -1));
    this.setStep(last.from);
  }

  protected finish(uitkomst: Result): void {
    this.store.upsert({
      id: newId(),
      created: new Date().toISOString(),
      datum: today(),
      zorg: this.zorg.trim(),
      uitkomst,
      actie: uitkomst === 'los' ? '' : this.actie.trim(),
      wanneer: uitkomst === 'plan' ? this.wanneer.trim() : '',
    });
    this.result.set(uitkomst);
    this.setStep('klaar');
  }

  protected park(): void {
    if (this.parked()) return;
    this.worries.upsert({ id: newId(), created: new Date().toISOString(), tekst: this.zorg.trim() });
    this.parked.set(true);
    this.toast.show($localize`:@@tree.parkedToast:Toegevoegd aan je parkeerlijst`);
  }

  protected remove(id: string): void {
    this.store.remove(id);
    this.toast.show($localize`:@@form.toast.removed:Verwijderd`);
  }

  protected restart(): void {
    this.zorg = this.actie = this.wanneer = '';
    this.trail.set([]);
    this.result.set(null);
    this.parked.set(false);
    this.setStep('zorg');
  }
}
