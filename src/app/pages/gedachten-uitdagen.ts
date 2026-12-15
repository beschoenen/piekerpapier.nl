import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { COMMON, FormExercise, orDash, shorten } from '../core/form-exercise';
import { Entry, mergeShape, newId, niceDate, today } from '../core/storage';
import { ListInput } from '../shared/list-input';
import { PageHead } from '../shared/page-head';
import { SavedList } from '../shared/saved-list';
import { Scale } from '../shared/scale';

interface ChallengeEntry extends Entry {
  datum: string;
  situatie: string;
  gedachte: string;
  geloofVoor: number;
  voor: string[];
  tegen: string[];
  antwoorden: string[];
  alternatief: string;
  geloofAlternatief: number;
  geloofNa: number;
}

const QUESTIONS = [
  $localize`:@@ch.q1:Wat zou ik zeggen tegen een goede vriend met deze gedachte?`,
  $localize`:@@ch.q2:Wat is het ergste dat kan gebeuren? Het beste? En het meest waarschijnlijke?`,
  $localize`:@@ch.q3:Hoe kijk ik hier over een week, een maand of een jaar tegenaan?`,
  $localize`:@@ch.q4:Zie ik iets over het hoofd? Maak ik misschien een denkfout?`,
  $localize`:@@ch.q5:Wat levert deze gedachte me op, en wat kost hij me?`,
];

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function blank(): ChallengeEntry {
  return { id: newId(), created: '', datum: today(), situatie: '', gedachte: '', geloofVoor: 70, voor: [], tegen: [], antwoorden: QUESTIONS.map(() => ''), alternatief: '', geloofAlternatief: 50, geloofNa: 50 };
}

function normalize(raw: Record<string, unknown>, b: ChallengeEntry): ChallengeEntry {
  const e = mergeShape(b, raw);
  e.voor = strings(raw['voor']);
  e.tegen = strings(raw['tegen']);
  const a = Array.isArray(raw['antwoorden']) ? raw['antwoorden'] : [];
  e.antwoorden = QUESTIONS.map((_, i) => (typeof a[i] === 'string' ? (a[i] as string) : ''));
  return e;
}

@Component({
  selector: 'pp-gedachten-uitdagen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, PageHead, SavedList, Scale, ListInput],
  template: `
    <pp-page-head slug="gedachten-uitdagen">
      <ng-container i18n="@@ch.intro">Een gedachte is geen feit. Zet de gedachte in de getuigenbank: welk bewijs is er voor, en welk tegen? Zoek daarna een gedachte die beter bij de feiten past.</ng-container>
    </pp-page-head>

    <div class="narrow section" (input)="touch()">
      <p class="small muted status" role="status">{{ status() }}</p>

      <section class="step" aria-labelledby="ch-1">
        <span class="num" aria-hidden="true">1</span>
        <div>
          <h2 id="ch-1" i18n="@@ch.1.title">De gedachte</h2>
          <label class="f"><span><ng-container i18n="@@ch.1.situation">Situatie</ng-container> <span class="hint" i18n="@@ch.1.situationHint">Wat gebeurde er?</span></span>
            <input type="text" [(ngModel)]="m.situatie" i18n-placeholder="@@ch.1.situationPh" placeholder="Ik moet morgen een presentatie geven." />
          </label>
          <label class="f mt"><span><ng-container i18n="@@ch.1.thought">Gedachte</ng-container> <span class="hint" i18n="@@ch.1.thoughtHint">Wat zegt je hoofd?</span></span>
            <textarea [(ngModel)]="m.gedachte" i18n-placeholder="@@ch.1.thoughtPh" placeholder="Ik ga blokkeren en iedereen ziet dat ik het niet kan."></textarea>
          </label>
          <pp-scale [label]="t.belief" [low]="t.not" [high]="t.fully" [(value)]="m.geloofVoor" />
        </div>
      </section>

      <section class="step" aria-labelledby="ch-2">
        <span class="num" aria-hidden="true">2</span>
        <div>
          <h2 id="ch-2" i18n="@@ch.2.title">Bewijs</h2>
          <p class="q" i18n="@@ch.2.q">Alleen feiten tellen. Een gevoel of een vermoeden is geen bewijs.</p>
          <div class="evidence">
            <div class="col pro">
              <h3 i18n="@@ch.2.for">Bewijs voor</h3>
              <pp-list-input [(value)]="m.voor" (valueChange)="touch()" [label]="t.forLabel" [placeholder]="t.forPh" />
            </div>
            <div class="col con">
              <h3 i18n="@@ch.2.against">Bewijs tegen</h3>
              <pp-list-input [(value)]="m.tegen" (valueChange)="touch()" [label]="t.againstLabel" [placeholder]="t.againstPh" />
            </div>
          </div>
          @if (m.voor.length || m.tegen.length) {
            <div class="balance" aria-hidden="true">
              <span class="pro" [style.flex-grow]="m.voor.length || 0.001" i18n="@@ch.2.nFor">{{ m.voor.length }} voor</span>
              <span class="con" [style.flex-grow]="m.tegen.length || 0.001" i18n="@@ch.2.nAgainst">{{ m.tegen.length }} tegen</span>
            </div>
          }
        </div>
      </section>

      <section class="step" aria-labelledby="ch-3">
        <span class="num" aria-hidden="true">3</span>
        <div>
          <h2 id="ch-3" i18n="@@ch.3.title">Vragen aan jezelf</h2>
          <p class="q" i18n="@@ch.3.q">Beantwoord de vragen die iets opleveren. Je hoeft ze niet allemaal te doen. Hulp nodig? Bekijk de <a routerLink="/denkfouten">denkfouten</a>.</p>
          @for (q of questions; track $index) {
            <label class="f mt">{{ q }}<textarea class="short" [(ngModel)]="m.antwoorden[$index]"></textarea></label>
          }
        </div>
      </section>

      <section class="step" aria-labelledby="ch-4">
        <span class="num alt" aria-hidden="true">4</span>
        <div>
          <h2 id="ch-4" i18n="@@ch.4.title">Een betere gedachte</h2>
          <p class="q" id="ch-4q" i18n="@@ch.4.q">Geen positief denken, maar realistisch denken. Wat klopt beter, nu je alles op een rij hebt?</p>
          <textarea [(ngModel)]="m.alternatief" aria-labelledby="ch-4" aria-describedby="ch-4q" i18n-placeholder="@@ch.4.ph" placeholder="Ik ben zenuwachtig, maar ik ben goed voorbereid. Als ik even stok, kijk ik op mijn aantekeningen."></textarea>
          <pp-scale [label]="t.beliefNew" [low]="t.not" [high]="t.fully" [(value)]="m.geloofAlternatief" />
          <pp-scale [label]="t.beliefAfter" [low]="t.not" [high]="t.fully" [(value)]="m.geloofNa" />
          <div class="compare" role="img" [attr.aria-label]="t.compare(m.geloofVoor, m.geloofNa)">
            <div><span class="small" i18n="@@ch.4.before">Eerst</span><span class="b"><span [style.width.%]="m.geloofVoor"></span></span><span class="hand">{{ m.geloofVoor }}%</span></div>
            <div><span class="small" i18n="@@ch.4.now">Nu</span><span class="b now"><span [style.width.%]="m.geloofNa"></span></span><span class="hand">{{ m.geloofNa }}%</span></div>
          </div>
        </div>
      </section>

      <div class="actions">
        <button type="button" class="btn pri" (click)="save()">{{ c.save }}</button>
        <button type="button" class="btn" (click)="copy()">{{ c.copy }}</button>
        <button type="button" class="btn quiet" (click)="startNew()" i18n="@@ch.new">Nieuwe gedachte</button>
      </div>

      <pp-saved-list [items]="saved()" [activeId]="activeId()" (open)="open($event)" (remove)="remove($event)" />
    </div>
  `,
  styles: `
    .mt { margin-top: 14px; }
    textarea.short { min-height: 64px; }
    .evidence { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 14px; }
    .col { background: var(--paper); border-radius: 12px; padding: 14px; border-top: 5px solid; }
    .col.pro { border-color: var(--danger); }
    .col.con { border-color: var(--ok); }
    h3 { margin: 0 0 6px; }
    .balance { display: flex; gap: 4px; margin-top: 12px; font-weight: 600; font-size: 14px; }
    .balance span { flex-basis: 0; padding: 6px 10px; border-radius: 6px; color: light-dark(#fff, #0c1124); white-space: nowrap; overflow: hidden; transition: flex-grow .3s; }
    .balance .pro { background: var(--danger); }
    .balance .con { background: var(--ok); text-align: end; }
    .compare { display: grid; gap: 8px; margin-top: 16px; }
    .compare > div { display: grid; grid-template-columns: 3em minmax(0, 1fr) 3.2em; align-items: center; gap: 10px; }
    .compare .hand { font-size: 24px; color: var(--pen); text-align: end; }
    .b { height: 14px; background: var(--paper); border-radius: 7px; overflow: hidden; }
    .b span { display: block; height: 100%; background: var(--muted); transition: width .3s; }
    .b.now span { background: var(--pen); }
  `,
})
export class GedachtenUitdagen extends FormExercise<ChallengeEntry> {
  protected readonly c = COMMON;
  protected readonly questions = QUESTIONS;
  protected readonly t = {
    belief: $localize`:@@gs.belief:Hoe sterk geloof je deze gedachte?`,
    beliefNew: $localize`:@@ch.beliefNew:Hoe sterk geloof je deze nieuwe gedachte?`,
    beliefAfter: $localize`:@@ch.beliefAfter:En hoe sterk geloof je de eerste gedachte nu nog?`,
    not: $localize`:@@scale.not:niet`,
    fully: $localize`:@@scale.fully:helemaal`,
    forLabel: $localize`:@@ch.forLabel:Nieuw bewijs voor`,
    forPh: $localize`:@@ch.forPh:Vorige keer stokte ik even.`,
    againstLabel: $localize`:@@ch.againstLabel:Nieuw bewijs tegen`,
    againstPh: $localize`:@@ch.againstPh:Ik heb het drie keer geoefend.`,
    compare: (a: number, b: number) => $localize`:@@ch.compare:Geloof in de eerste gedachte: eerst ${a}:before: procent, nu ${b}:after: procent`,
  };

  constructor() {
    super('gedachten-uitdagen', blank, normalize);
  }

  protected titleOf(e: ChallengeEntry) {
    return shorten(e.gedachte || e.situatie);
  }
  protected subOf(e: ChallengeEntry) {
    return `${niceDate(e.datum)} · ` + $localize`:@@ch.sub:van ${e.geloofVoor}:before:% naar ${e.geloofNa}:after:%`;
  }
  protected override validate(e: ChallengeEntry) {
    return e.gedachte.trim() ? null : $localize`:@@ch.validate:Schrijf eerst de gedachte op`;
  }
  protected toText(e: ChallengeEntry) {
    const list = (l: string[]) => (l.length ? l.map((x) => '- ' + x).join('\n') : '-');
    const qa = QUESTIONS.map((q, i) => (e.antwoorden[i]?.trim() ? `${q}\n${e.antwoorden[i].trim()}` : '')).filter(Boolean).join('\n\n');
    const H = {
      title: $localize`:@@ch.txt.title:GEDACHTEN UITDAGEN`,
      sit: $localize`:@@ch.txt.situation:Situatie:`,
      th: $localize`:@@ch.txt.thought:Gedachte (${e.geloofVoor}:belief:%):`,
      pro: $localize`:@@ch.txt.for:Bewijs voor:`,
      con: $localize`:@@ch.txt.against:Bewijs tegen:`,
      alt: $localize`:@@ch.txt.alt:Betere gedachte (${e.geloofAlternatief}:belief:%):`,
      now: $localize`:@@ch.txt.now:Geloof in de eerste gedachte nu: ${e.geloofNa}:belief:%`,
    };
    return `${H.title}, ${niceDate(e.datum)}\n\n${H.sit} ${orDash(e.situatie)}\n${H.th} ${orDash(e.gedachte)}\n\n${H.pro}\n${list(e.voor)}\n\n${H.con}\n${list(e.tegen)}${qa ? '\n\n' + qa : ''}\n\n${H.alt} ${orDash(e.alternatief)}\n${H.now}`;
  }
}
