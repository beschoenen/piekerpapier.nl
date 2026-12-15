import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { COMMON, FormExercise, orDash, shorten } from '../core/form-exercise';
import { Entry, mergeShape, newId, niceDate, today } from '../core/storage';
import { PageHead } from '../shared/page-head';
import { SavedList } from '../shared/saved-list';
import { Scale } from '../shared/scale';

type Result = '' | 'ja' | 'deels' | 'nee';

interface ExperimentEntry extends Entry {
  datum: string;
  gedachte: string;
  voorspelling: string;
  geloofVoor: number;
  experiment: string;
  wanneer: string;
  obstakels: string;
  gebeurd: string;
  uitgekomen: Result;
  geleerd: string;
  geloofNa: number;
}

const OUTCOMES: { id: Result; label: string }[] = [
  { id: 'ja', label: $localize`:@@exp.yes:Ja` },
  { id: 'deels', label: $localize`:@@exp.partly:Deels` },
  { id: 'nee', label: $localize`:@@exp.no:Nee` },
];

function blank(): ExperimentEntry {
  return { id: newId(), created: '', datum: today(), gedachte: '', voorspelling: '', geloofVoor: 70, experiment: '', wanneer: '', obstakels: '', gebeurd: '', uitgekomen: '', geleerd: '', geloofNa: 50 };
}

function normalize(raw: Record<string, unknown>, b: ExperimentEntry): ExperimentEntry {
  const e = mergeShape(b, raw);
  if (!['', 'ja', 'deels', 'nee'].includes(e.uitgekomen)) e.uitgekomen = '';
  return e;
}

@Component({
  selector: 'pp-gedragsexperiment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, PageHead, SavedList, Scale],
  template: `
    <pp-page-head slug="gedragsexperiment">
      <ng-container i18n="@@exp.intro">Je hoofd voorspelt vaak dat iets slecht afloopt. Met een experiment test je dat in het echt. Je vult het in twee keer in: eerst het plan, daarna wat er echt gebeurde.</ng-container>
    </pp-page-head>

    <div class="narrow section" (input)="touch()">
      <p class="small muted status" role="status">{{ status() }}</p>
      <p class="safe" i18n="@@exp.safety">Kies een experiment dat veilig is en dat je aankunt. Twijfel je? Bespreek het eerst met je behandelaar.</p>

      <h2 class="phase hand" i18n="@@exp.before">Voor het experiment</h2>

      <section class="step" aria-labelledby="exp-1">
        <span class="num" aria-hidden="true">1</span>
        <div>
          <h3 id="exp-1" i18n="@@exp.1.title">Wat wil je testen?</h3>
          <label class="f"><ng-container i18n="@@exp.1.thought">De gedachte</ng-container><input type="text" [(ngModel)]="m.gedachte" i18n-placeholder="@@exp.1.thoughtPh" placeholder="Als ik nee zeg, worden mensen boos op me." /></label>
          <label class="f mt"><span><ng-container i18n="@@exp.1.predict">Wat voorspel je precies?</ng-container> <span class="hint" i18n="@@exp.1.predictHint">Maak het meetbaar: wat zie of hoor je dan?</span></span>
            <textarea [(ngModel)]="m.voorspelling" i18n-placeholder="@@exp.1.predictPh" placeholder="Mijn collega reageert geïrriteerd en vraagt me nooit meer iets."></textarea>
          </label>
          <pp-scale [label]="t.sure" [low]="t.not" [high]="t.verySure" [(value)]="m.geloofVoor" />
        </div>
      </section>

      <section class="step" aria-labelledby="exp-2">
        <span class="num" aria-hidden="true">2</span>
        <div>
          <h3 id="exp-2" i18n="@@exp.2.title">Het experiment</h3>
          <div class="grid2">
            <label class="f"><ng-container i18n="@@exp.2.what">Wat ga je doen?</ng-container><textarea [(ngModel)]="m.experiment" i18n-placeholder="@@exp.2.whatPh" placeholder="Ik zeg vriendelijk nee als ik gevraagd word voor een extra klus."></textarea></label>
            <label class="f"><ng-container i18n="@@exp.2.when">Wanneer en waar?</ng-container><textarea [(ngModel)]="m.wanneer" i18n-placeholder="@@exp.2.whenPh" placeholder="Deze week op het werk."></textarea></label>
          </div>
          <label class="f mt"><ng-container i18n="@@exp.2.obstacles">Wat kan het lastig maken, en hoe los je dat op?</ng-container>
            <textarea [(ngModel)]="m.obstakels" i18n-placeholder="@@exp.2.obstaclesPh" placeholder="Ik ga twijfelen. Ik schrijf vooraf op wat ik wil zeggen."></textarea>
          </label>
        </div>
      </section>

      <h2 class="phase hand" i18n="@@exp.after">Na het experiment</h2>

      <section class="step" aria-labelledby="exp-3">
        <span class="num alt" aria-hidden="true">3</span>
        <div>
          <h3 id="exp-3" i18n="@@exp.3.title">Wat gebeurde er?</h3>
          <textarea [(ngModel)]="m.gebeurd" aria-labelledby="exp-3" i18n-placeholder="@@exp.3.ph" placeholder="Ze zei: prima, dan vraag ik het iemand anders."></textarea>
          <p class="lbl" id="exp-3r" i18n="@@exp.3.result">Kwam je voorspelling uit?</p>
          <div class="chips" role="group" aria-labelledby="exp-3r">
            @for (o of outcomes; track o.id) {
              <button type="button" class="chip" [attr.aria-pressed]="m.uitgekomen === o.id" (click)="setResult(o.id)">{{ o.label }}</button>
            }
          </div>
          <label class="f mt"><ng-container i18n="@@exp.3.learned">Wat heb je geleerd?</ng-container>
            <textarea [(ngModel)]="m.geleerd" i18n-placeholder="@@exp.3.learnedPh" placeholder="Nee zeggen kan zonder dat iemand boos wordt."></textarea>
          </label>
          <pp-scale [label]="t.after" [low]="t.not" [high]="t.fully" [(value)]="m.geloofNa" />
        </div>
      </section>

      <div class="actions">
        <button type="button" class="btn pri" (click)="save()">{{ c.save }}</button>
        <button type="button" class="btn" (click)="copy()">{{ c.copy }}</button>
        <button type="button" class="btn quiet" (click)="startNew()" i18n="@@exp.new">Nieuw experiment</button>
      </div>

      <pp-saved-list [heading]="t.savedHeading" [empty]="t.savedEmpty" [items]="saved()" [activeId]="activeId()" (open)="open($event)" (remove)="remove($event)" />
    </div>
  `,
  styles: `
    .safe { background: var(--sheet); border-left: 4px solid var(--pen); padding: 10px 14px; border-radius: 0 10px 10px 0; font-size: 15px; }
    .phase { font-size: 30px; font-weight: 600; color: var(--pen); margin: 22px 0 10px; }
    .step h3 { font-size: 20px; margin-bottom: 8px; }
    .mt { margin-top: 14px; }
  `,
})
export class Gedragsexperiment extends FormExercise<ExperimentEntry> {
  protected readonly c = COMMON;
  protected readonly outcomes = OUTCOMES;
  protected readonly t = {
    sure: $localize`:@@exp.sure:Hoe zeker ben je dat dit gebeurt?`,
    verySure: $localize`:@@exp.verySure:heel zeker`,
    after: $localize`:@@exp.beliefAfter:Hoe sterk geloof je de oorspronkelijke gedachte nu?`,
    not: $localize`:@@scale.not:niet`,
    fully: $localize`:@@scale.fully:helemaal`,
    savedHeading: $localize`:@@exp.savedHeading:Experimenten`,
    savedEmpty: $localize`:@@exp.savedEmpty:Nog geen experimenten opgeslagen.`,
  };

  constructor() {
    super('gedragsexperiment', blank, normalize);
  }

  protected setResult(r: Result): void {
    this.m.uitgekomen = r;
    this.touch();
  }

  protected titleOf(e: ExperimentEntry) {
    return shorten(e.gedachte || e.voorspelling);
  }
  protected subOf(e: ExperimentEntry) {
    const o = OUTCOMES.find((x) => x.id === e.uitgekomen);
    return niceDate(e.datum) + ' · ' + (o ? $localize`:@@exp.subDone:voorspelling uitgekomen: ${o.label.toLowerCase()}:result:` : $localize`:@@exp.subTodo:nog te doen`);
  }
  protected override validate(e: ExperimentEntry) {
    return e.gedachte.trim() || e.voorspelling.trim() ? null : $localize`:@@exp.validate:Schrijf eerst op wat je wilt testen`;
  }
  protected toText(e: ExperimentEntry) {
    const o = OUTCOMES.find((x) => x.id === e.uitgekomen)?.label ?? '-';
    const H = {
      title: $localize`:@@exp.txt.title:GEDRAGSEXPERIMENT`,
      th: $localize`:@@exp.txt.thought:Gedachte:`,
      pr: $localize`:@@exp.txt.predict:Voorspelling (${e.geloofVoor}:pct:% zeker):`,
      ex: $localize`:@@exp.txt.experiment:Experiment:`,
      when: $localize`:@@exp.txt.when:Wanneer en waar:`,
      obs: $localize`:@@exp.txt.obstacles:Obstakels en oplossing:`,
      hap: $localize`:@@exp.txt.happened:Wat gebeurde er:`,
      res: $localize`:@@exp.txt.result:Voorspelling uitgekomen:`,
      learn: $localize`:@@exp.txt.learned:Geleerd:`,
      now: $localize`:@@exp.txt.now:Geloof in de gedachte nu: ${e.geloofNa}:pct:%`,
    };
    return `${H.title}, ${niceDate(e.datum)}\n\n${H.th} ${orDash(e.gedachte)}\n${H.pr} ${orDash(e.voorspelling)}\n\n${H.ex} ${orDash(e.experiment)}\n${H.when} ${orDash(e.wanneer)}\n${H.obs} ${orDash(e.obstakels)}\n\n${H.hap} ${orDash(e.gebeurd)}\n${H.res} ${o}\n${H.learn} ${orDash(e.geleerd)}\n${H.now}`;
  }
}
