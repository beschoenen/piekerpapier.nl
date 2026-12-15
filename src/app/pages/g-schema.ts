import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormExercise, COMMON, orDash, shorten } from '../core/form-exercise';
import { Entry, isObject, mergeShape, newId, niceDate, today } from '../core/storage';
import { PageHead } from '../shared/page-head';
import { SavedList } from '../shared/saved-list';
import { Scale } from '../shared/scale';

interface GSchemaEntry extends Entry {
  datum: string;
  gebeurtenis: string;
  gedachten: string;
  geloof: number;
  /** Feeling id (or own text) mapped to a strength from 0 to 10. */
  gevoelens: Record<string, number>;
  gedrag: string;
  kort: string;
  lang: string;
  helpend: string;
  geloofNa: number;
}

const FEELINGS: { id: string; label: string }[] = [
  { id: 'angstig', label: $localize`:@@feel.angstig:Angstig` },
  { id: 'boos', label: $localize`:@@feel.boos:Boos` },
  { id: 'verdrietig', label: $localize`:@@feel.verdrietig:Verdrietig` },
  { id: 'somber', label: $localize`:@@feel.somber:Somber` },
  { id: 'schuldig', label: $localize`:@@feel.schuldig:Schuldig` },
  { id: 'beschaamd', label: $localize`:@@feel.beschaamd:Beschaamd` },
  { id: 'gespannen', label: $localize`:@@feel.gespannen:Gespannen` },
  { id: 'teleurgesteld', label: $localize`:@@feel.teleurgesteld:Teleurgesteld` },
  { id: 'eenzaam', label: $localize`:@@feel.eenzaam:Eenzaam` },
  { id: 'jaloers', label: $localize`:@@feel.jaloers:Jaloers` },
  { id: 'onzeker', label: $localize`:@@feel.onzeker:Onzeker` },
  { id: 'opgelucht', label: $localize`:@@feel.opgelucht:Opgelucht` },
  { id: 'blij', label: $localize`:@@feel.blij:Blij` },
];
const LABEL = new Map(FEELINGS.map((f) => [f.id, f.label]));
const feelingLabel = (key: string) => LABEL.get(key) ?? key;

function blank(): GSchemaEntry {
  return { id: newId(), created: '', datum: today(), gebeurtenis: '', gedachten: '', geloof: 50, gevoelens: {}, gedrag: '', kort: '', lang: '', helpend: '', geloofNa: 50 };
}

function normalize(raw: Record<string, unknown>, b: GSchemaEntry): GSchemaEntry {
  const e = mergeShape(b, raw);
  const g: Record<string, number> = {};
  if (isObject(raw['gevoelens'])) {
    for (const [k, v] of Object.entries(raw['gevoelens'])) if (typeof v === 'number') g[k] = Math.max(0, Math.min(10, v));
  }
  e.gevoelens = g;
  return e;
}

@Component({
  selector: 'pp-g-schema',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, PageHead, SavedList, Scale],
  template: `
    <pp-page-head slug="g-schema">
      <ng-container i18n="@@gs.intro">Zet een lastige situatie op een rij. Begin bij wat er gebeurde en werk stap voor stap naar de gevolgen. Zo zie je hoe je gedachten je gevoel en gedrag sturen.</ng-container>
    </pp-page-head>

    <div class="narrow section" (input)="touch()">
      <div class="row between top">
        <label class="f date"><ng-container i18n="@@common.date">Datum</ng-container><input type="date" [(ngModel)]="m.datum" /></label>
        <span class="small muted" role="status">{{ status() }}</span>
      </div>

      <section class="step" aria-labelledby="gs-1">
        <span class="num" aria-hidden="true">1</span>
        <div>
          <h2 id="gs-1" i18n="@@gs.1.title">Gebeurtenis</h2>
          <p class="q" id="gs-1q" i18n="@@gs.1.q">Wat gebeurde er? Beschrijf het feitelijk: wie, wat, waar, wanneer. Alsof een camera het filmt.</p>
          <textarea [(ngModel)]="m.gebeurtenis" aria-labelledby="gs-1" aria-describedby="gs-1q" i18n-placeholder="@@gs.1.ph" placeholder="Mijn collega reageerde niet op mijn bericht in de groepsapp."></textarea>
        </div>
      </section>

      <section class="step" aria-labelledby="gs-2">
        <span class="num" aria-hidden="true">2</span>
        <div>
          <h2 id="gs-2" i18n="@@gs.2.title">Gedachten</h2>
          <p class="q" id="gs-2q" i18n="@@gs.2.q">Wat ging er door je hoofd? Schrijf de gedachten letterlijk op, ook als ze overdreven lijken.</p>
          <textarea [(ngModel)]="m.gedachten" aria-labelledby="gs-2" aria-describedby="gs-2q" i18n-placeholder="@@gs.2.ph" placeholder="Ze vindt mijn idee vast dom."></textarea>
          <pp-scale [label]="t.belief" [low]="t.not" [high]="t.fully" [(value)]="m.geloof" (valueChange)="touch()" />
        </div>
      </section>

      <section class="step" aria-labelledby="gs-3">
        <span class="num" aria-hidden="true">3</span>
        <div>
          <h2 id="gs-3" i18n="@@gs.3.title">Gevoelens</h2>
          <p class="q" id="gs-3q" i18n="@@gs.3.q">Wat voelde je? Kies een of meer gevoelens en geef aan hoe sterk ze waren.</p>
          <div class="chips" role="group" aria-labelledby="gs-3" aria-describedby="gs-3q">
            @for (f of chips(); track f.id) {
              <button type="button" class="chip" [attr.aria-pressed]="f.on" (click)="toggle(f.id)">{{ f.label }}</button>
            }
          </div>
          <label class="f other"><ng-container i18n="@@gs.3.other">Ander gevoel</ng-container>
            <input type="text" i18n-placeholder="@@gs.3.otherPh" placeholder="Typ en druk op Enter" (input)="$event.stopPropagation()" (keydown.enter)="addFeeling($event)" />
          </label>
          @for (f of chosen(); track f.id) {
            <pp-scale [label]="f.label" [min]="0" [max]="10" [step]="1" unit="" [value]="f.value" (valueChange)="setFeeling(f.id, $event)" />
          }
        </div>
      </section>

      <section class="step" aria-labelledby="gs-4">
        <span class="num" aria-hidden="true">4</span>
        <div>
          <h2 id="gs-4" i18n="@@gs.4.title">Gedrag</h2>
          <p class="q" id="gs-4q" i18n="@@gs.4.q">Wat deed je, of wat liet je juist na? Ook wat je lichaam deed hoort hier.</p>
          <textarea [(ngModel)]="m.gedrag" aria-labelledby="gs-4" aria-describedby="gs-4q" i18n-placeholder="@@gs.4.ph" placeholder="Ik heb de rest van de dag niets meer gezegd."></textarea>
        </div>
      </section>

      <section class="step" aria-labelledby="gs-5">
        <span class="num" aria-hidden="true">5</span>
        <div>
          <h2 id="gs-5" i18n="@@gs.5.title">Gevolgen</h2>
          <p class="q" i18n="@@gs.5.q">Wat leverde het op, voor jezelf en voor anderen?</p>
          <div class="grid2">
            <label class="f"><ng-container i18n="@@gs.5.short">Op korte termijn</ng-container><textarea [(ngModel)]="m.kort" i18n-placeholder="@@gs.5.shortPh" placeholder="Even opgelucht, geen confrontatie."></textarea></label>
            <label class="f"><ng-container i18n="@@gs.5.long">Op lange termijn</ng-container><textarea [(ngModel)]="m.lang" i18n-placeholder="@@gs.5.longPh" placeholder="Ik voel me buitengesloten en pieker meer."></textarea></label>
          </div>
        </div>
      </section>

      <section class="step" aria-labelledby="gs-6">
        <span class="num alt" aria-hidden="true">+</span>
        <div>
          <h2 id="gs-6"><ng-container i18n="@@gs.6.title">Helpende gedachte</ng-container> <span class="hint" i18n="@@common.optional">(mag je overslaan)</span></h2>
          <p class="q" id="gs-6q" i18n="@@gs.6.q">Welke gedachte klopt beter, of helpt je meer? Wil je hier dieper op ingaan, gebruik dan <a routerLink="/gedachten-uitdagen">Gedachten uitdagen</a>.</p>
          <textarea [(ngModel)]="m.helpend" aria-labelledby="gs-6" aria-describedby="gs-6q" i18n-placeholder="@@gs.6.ph" placeholder="Ze is misschien gewoon druk. Ik kan het haar morgen vragen."></textarea>
          <pp-scale [label]="t.beliefAfter" [low]="t.not" [high]="t.fully" [(value)]="m.geloofNa" (valueChange)="touch()" />
        </div>
      </section>

      <div class="actions">
        <button type="button" class="btn pri" (click)="save()">{{ c.save }}</button>
        <button type="button" class="btn" (click)="copy()">{{ c.copy }}</button>
        <button type="button" class="btn quiet" (click)="startNew()" i18n="@@gs.new">Nieuw schema</button>
      </div>

      <pp-saved-list [heading]="t.savedHeading" [empty]="t.savedEmpty" [items]="saved()" [activeId]="activeId()" (open)="open($event)" (remove)="remove($event)" />
    </div>
  `,
  styles: `
    .top { margin-bottom: 16px; align-items: end; }
    .date { width: 190px; }
    .other { margin-top: 12px; max-width: 320px; }
  `,
})
export class GSchema extends FormExercise<GSchemaEntry> {
  protected readonly c = COMMON;
  protected readonly t = {
    belief: $localize`:@@gs.belief:Hoe sterk geloof je deze gedachte?`,
    beliefAfter: $localize`:@@gs.beliefAfter:Hoe sterk geloof je de eerste gedachte nu nog?`,
    not: $localize`:@@scale.not:niet`,
    fully: $localize`:@@scale.fully:helemaal`,
    savedHeading: $localize`:@@gs.savedHeading:Opgeslagen schema's`,
    savedEmpty: $localize`:@@gs.savedEmpty:Nog geen schema's opgeslagen.`,
  };

  protected readonly chips = computed(() => {
    this.rev();
    const g = this.m.gevoelens;
    const own = Object.keys(g).filter((k) => !LABEL.has(k)).map((k) => ({ id: k, label: k }));
    return [...FEELINGS, ...own].map((f) => ({ ...f, on: Object.hasOwn(g, f.id) }));
  });
  protected readonly chosen = computed(() => {
    this.rev();
    return Object.entries(this.m.gevoelens).map(([id, value]) => ({ id, value, label: feelingLabel(id) }));
  });

  constructor() {
    super('g-schema', blank, normalize);
  }

  protected titleOf(e: GSchemaEntry) {
    return shorten(e.gebeurtenis || e.gedachten);
  }
  protected subOf(e: GSchemaEntry) {
    const f = Object.keys(e.gevoelens).map(feelingLabel);
    return niceDate(e.datum) + (f.length ? ' · ' + f.join(', ') : '');
  }
  protected override validate(e: GSchemaEntry) {
    return e.gebeurtenis.trim() || e.gedachten.trim() ? null : $localize`:@@gs.validate:Vul eerst de gebeurtenis of je gedachten in`;
  }
  protected toText(e: GSchemaEntry) {
    const f = Object.entries(e.gevoelens).map(([n, v]) => `${feelingLabel(n)} (${v}/10)`).join(', ');
    const H = {
      title: $localize`:@@gs.txt.title:G-SCHEMA`,
      g1: $localize`:@@gs.txt.1:1. Gebeurtenis`,
      g2: $localize`:@@gs.txt.2:2. Gedachten (geloof ${e.geloof}:belief:%)`,
      g3: $localize`:@@gs.txt.3:3. Gevoelens`,
      g4: $localize`:@@gs.txt.4:4. Gedrag`,
      g5: $localize`:@@gs.txt.5:5. Gevolgen`,
      kort: $localize`:@@gs.txt.short:Korte termijn:`,
      lang: $localize`:@@gs.txt.long:Lange termijn:`,
      h: $localize`:@@gs.txt.helpful:Helpende gedachte`,
      after: $localize`:@@gs.txt.after:Geloof in de eerste gedachte nu: ${e.geloofNa}:belief:%`,
    };
    let s = `${H.title}, ${niceDate(e.datum)}\n\n${H.g1}\n${orDash(e.gebeurtenis)}\n\n${H.g2}\n${orDash(e.gedachten)}\n\n${H.g3}\n${orDash(f)}\n\n${H.g4}\n${orDash(e.gedrag)}\n\n${H.g5}\n${H.kort} ${orDash(e.kort)}\n${H.lang} ${orDash(e.lang)}`;
    if (e.helpend.trim()) s += `\n\n${H.h}\n${e.helpend.trim()}\n${H.after}`;
    return s;
  }

  protected toggle(id: string): void {
    const g = { ...this.m.gevoelens };
    if (Object.hasOwn(g, id)) delete g[id];
    else g[id] = 5;
    this.m.gevoelens = g;
    this.touch();
  }
  protected setFeeling(id: string, v: number): void {
    this.m.gevoelens = { ...this.m.gevoelens, [id]: v };
    this.touch();
  }
  protected addFeeling(ev: Event): void {
    ev.preventDefault();
    const el = ev.target as HTMLInputElement;
    const v = el.value.trim();
    if (!v) return;
    const label = v.charAt(0).toUpperCase() + v.slice(1);
    const preset = FEELINGS.find((f) => f.label.toLowerCase() === v.toLowerCase());
    this.m.gevoelens = { ...this.m.gevoelens, [preset ? preset.id : label]: 5 };
    el.value = '';
    this.touch();
  }
}
