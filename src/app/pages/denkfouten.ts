import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { COMMON, FormExercise, orDash, shorten } from '../core/form-exercise';
import { Entry, mergeShape, newId, niceDate, today } from '../core/storage';
import { PageHead } from '../shared/page-head';
import { SavedList } from '../shared/saved-list';

interface Distortion {
  id: string;
  naam: string;
  uitleg: string;
  voorbeeld: string;
  vraag: string;
}

const DISTORTIONS: Distortion[] = [
  { id: 'zwartwit', naam: $localize`:@@df.zwartwit.name:Zwart-witdenken`, uitleg: $localize`:@@df.zwartwit.text:Je ziet alleen twee uitersten: alles of niets, goed of fout.`, voorbeeld: $localize`:@@df.zwartwit.ex:Als het niet perfect is, is het mislukt.`, vraag: $localize`:@@df.zwartwit.q:Waar zit het grijs tussen die twee uitersten?` },
  { id: 'ramp', naam: $localize`:@@df.ramp.name:Rampdenken`, uitleg: $localize`:@@df.ramp.text:Je springt meteen naar het ergste dat kan gebeuren.`, voorbeeld: $localize`:@@df.ramp.ex:Ik maak een fout, dus ik word ontslagen.`, vraag: $localize`:@@df.ramp.q:Wat is het meest waarschijnlijke dat gebeurt?` },
  { id: 'lezen', naam: $localize`:@@df.lezen.name:Gedachtenlezen`, uitleg: $localize`:@@df.lezen.text:Je denkt te weten wat een ander van je vindt.`, voorbeeld: $localize`:@@df.lezen.ex:Ze vindt me vast saai.`, vraag: $localize`:@@df.lezen.q:Hoe weet ik dat? Kan ik het vragen?` },
  { id: 'voorspellen', naam: $localize`:@@df.voorspellen.name:Voorspellen`, uitleg: $localize`:@@df.voorspellen.text:Je weet zeker hoe het gaat aflopen, en dat is slecht.`, voorbeeld: $localize`:@@df.voorspellen.ex:Het gaat toch mis.`, vraag: $localize`:@@df.voorspellen.q:Hoe vaak kwam zo’n voorspelling eerder echt uit?` },
  { id: 'generaliseren', naam: $localize`:@@df.generaliseren.name:Overgeneraliseren`, uitleg: $localize`:@@df.generaliseren.text:Eén gebeurtenis wordt een regel, met woorden als altijd en nooit.`, voorbeeld: $localize`:@@df.generaliseren.ex:Ik verpest ook altijd alles.`, vraag: $localize`:@@df.generaliseren.q:Is het echt altijd? Wanneer ging het wel goed?` },
  { id: 'filter', naam: $localize`:@@df.filter.name:Negatief filter`, uitleg: $localize`:@@df.filter.text:Je ziet alleen wat er misging en de rest valt weg.`, voorbeeld: $localize`:@@df.filter.ex:Eén kritische opmerking, dus de hele avond was slecht.`, vraag: $localize`:@@df.filter.q:Wat ging er wél goed?` },
  { id: 'wegpraten', naam: $localize`:@@df.wegpraten.name:Positieve dingen wegpraten`, uitleg: $localize`:@@df.wegpraten.text:Iets goeds telt niet mee, want het was geluk of het werd niet gemeend.`, voorbeeld: $localize`:@@df.wegpraten.ex:Dat compliment zei hij alleen uit beleefdheid.`, vraag: $localize`:@@df.wegpraten.q:Wat als ik het gewoon aanneem?` },
  { id: 'moeten', naam: $localize`:@@df.moeten.name:Moeten-denken`, uitleg: $localize`:@@df.moeten.text:Strenge regels voor jezelf of anderen, met moeten en horen.`, voorbeeld: $localize`:@@df.moeten.ex:Ik moet altijd sterk zijn.`, vraag: $localize`:@@df.moeten.q:Wat verandert er als je ‘ik moet’ vervangt door ‘ik wil graag’?` },
  { id: 'etiket', naam: $localize`:@@df.etiket.name:Etiketten plakken`, uitleg: $localize`:@@df.etiket.text:Je plakt een label op jezelf of een ander in plaats van gedrag te beschrijven.`, voorbeeld: $localize`:@@df.etiket.ex:Ik ben een mislukkeling.`, vraag: $localize`:@@df.etiket.q:Beschrijf ik nu wat ik deed, of wie ik ben?` },
  { id: 'persoonlijk', naam: $localize`:@@df.persoonlijk.name:Alles op jezelf betrekken`, uitleg: $localize`:@@df.persoonlijk.text:Je ziet jezelf als de oorzaak, ook als er veel meer meespeelt.`, voorbeeld: $localize`:@@df.persoonlijk.ex:Het feestje was saai door mij.`, vraag: $localize`:@@df.persoonlijk.q:Welke andere oorzaken spelen mee? Probeer de taartpunttechniek.` },
  { id: 'emotie', naam: $localize`:@@df.emotie.name:Emotioneel redeneren`, uitleg: $localize`:@@df.emotie.text:Je gevoel geldt als bewijs.`, voorbeeld: $localize`:@@df.emotie.ex:Ik voel me dom, dus ik ben dom.`, vraag: $localize`:@@df.emotie.q:Is dit een gevoel of een feit?` },
];
const IDS = new Set(DISTORTIONS.map((d) => d.id));

interface DistortionEntry extends Entry {
  datum: string;
  gedachte: string;
  gekozen: string[];
  notitie: string;
}

function blank(): DistortionEntry {
  return { id: newId(), created: '', datum: today(), gedachte: '', gekozen: [], notitie: '' };
}

function normalize(raw: Record<string, unknown>, b: DistortionEntry): DistortionEntry {
  const e = mergeShape(b, raw);
  e.gekozen = e.gekozen.filter((x) => typeof x === 'string' && IDS.has(x));
  return e;
}

@Component({
  selector: 'pp-denkfouten',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, PageHead, SavedList],
  template: `
    <pp-page-head slug="denkfouten">
      <ng-container i18n="@@df.intro">Iedereen maakt denkfouten. Het zijn vaste paden waar je hoofd in schiet, vooral als je moe of gespannen bent. Als je ze herkent, hebben ze minder grip op je.</ng-container>
    </pp-page-head>

    <div class="narrow section" (input)="touch()">
      <p class="small muted status" role="status">{{ status() }}</p>

      <section class="step" aria-labelledby="df-1">
        <span class="num" aria-hidden="true">1</span>
        <div>
          <h2 id="df-1" i18n="@@df.1.title">Welke gedachte wil je bekijken?</h2>
          <textarea [(ngModel)]="m.gedachte" aria-labelledby="df-1" i18n-placeholder="@@df.1.ph" placeholder="Ik heb het verpest, ze willen vast nooit meer met me afspreken."></textarea>
        </div>
      </section>

      <section class="step" aria-labelledby="df-2">
        <span class="num" aria-hidden="true">2</span>
        <div>
          <h2 id="df-2" i18n="@@df.2.title">Welke denkfouten herken je?</h2>
          <p class="q" i18n="@@df.2.q">Kies wat past. Vaak zijn het er meerdere tegelijk.</p>
          <div class="list" role="group" aria-labelledby="df-2">
            @for (d of items(); track d.id) {
              <button type="button" class="dist" [attr.aria-pressed]="d.on" (click)="pick(d.id)">
                <span class="box" aria-hidden="true">{{ d.on ? '✓' : '' }}</span>
                <span class="body">
                  <strong>{{ d.naam }}</strong>
                  <span>{{ d.uitleg }}</span>
                  <span class="hand ex">“{{ d.voorbeeld }}”</span>
                </span>
              </button>
            }
          </div>
        </div>
      </section>

      @if (chosen().length) {
        <section class="step" aria-labelledby="df-3">
          <span class="num alt" aria-hidden="true">3</span>
          <div>
            <h2 id="df-3" i18n="@@df.3.title">Stel de tegenvraag</h2>
            <ul class="qs">
              @for (d of chosen(); track d.id) {
                <li><strong>{{ d.naam }}:</strong> {{ d.vraag }}</li>
              }
            </ul>
            <label class="f"><ng-container i18n="@@df.3.notice">Wat merk je als je deze vragen beantwoordt?</ng-container>
              <textarea [(ngModel)]="m.notitie" i18n-placeholder="@@df.3.ph" placeholder="Het was één ongemakkelijk moment. Ze stuurde later nog een berichtje."></textarea>
            </label>
            <p class="small muted more" i18n="@@df.3.more">Wil je verder? Neem de gedachte mee naar <a routerLink="/gedachten-uitdagen">Gedachten uitdagen</a>.</p>
          </div>
        </section>
      }

      <div class="actions">
        <button type="button" class="btn pri" (click)="save()">{{ c.save }}</button>
        <button type="button" class="btn" (click)="copy()">{{ c.copy }}</button>
        <button type="button" class="btn quiet" (click)="startNew()" i18n="@@ch.new">Nieuwe gedachte</button>
      </div>

      <pp-saved-list [items]="saved()" [activeId]="activeId()" (open)="open($event)" (remove)="remove($event)" />
    </div>
  `,
  styles: `
    .list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 10px; }
    .dist { display: flex; gap: 12px; text-align: start; padding: 14px; border-radius: 12px; border: 2px solid transparent; background: var(--paper); color: var(--ink); font: inherit; cursor: pointer; }
    .dist:hover { border-color: var(--line); }
    .dist[aria-pressed=true] { border-color: var(--pen); }
    .box { flex: none; width: 26px; height: 26px; border-radius: 6px; border: 2px solid var(--pen); display: grid; place-items: center; color: var(--pen-ink); font-weight: 800; }
    .dist[aria-pressed=true] .box { background: var(--pen); }
    .body { display: grid; gap: 3px; font-size: 15px; line-height: 1.4; }
    .body strong { font-size: 17px; }
    .ex { color: var(--pen); font-size: 21px; line-height: 1.15; }
    .qs { margin: 0 0 14px; padding-left: 20px; }
    .qs li { margin-bottom: 6px; }
    .more { margin: 10px 0 0; }
  `,
})
export class Denkfouten extends FormExercise<DistortionEntry> {
  protected readonly c = COMMON;
  protected readonly items = computed(() => {
    this.rev();
    return DISTORTIONS.map((d) => ({ ...d, on: this.m.gekozen.includes(d.id) }));
  });
  protected readonly chosen = computed(() => this.items().filter((d) => d.on));

  constructor() {
    super('denkfouten', blank, normalize);
  }

  protected titleOf(e: DistortionEntry) {
    return shorten(e.gedachte);
  }
  protected subOf(e: DistortionEntry) {
    const names = DISTORTIONS.filter((d) => e.gekozen.includes(d.id)).map((d) => d.naam);
    return niceDate(e.datum) + (names.length ? ' · ' + names.join(', ') : '');
  }
  protected override validate(e: DistortionEntry) {
    return e.gedachte.trim() ? null : $localize`:@@ch.validate:Schrijf eerst de gedachte op`;
  }
  protected toText(e: DistortionEntry) {
    const ds = DISTORTIONS.filter((d) => e.gekozen.includes(d.id));
    const H = {
      title: $localize`:@@df.txt.title:DENKFOUTEN`,
      th: $localize`:@@df.txt.thought:Gedachte:`,
      found: $localize`:@@df.txt.found:Herkende denkfouten:`,
      note: $localize`:@@df.txt.note:Wat ik merk:`,
    };
    return `${H.title}, ${niceDate(e.datum)}\n\n${H.th} ${orDash(e.gedachte)}\n\n${H.found}\n${ds.length ? ds.map((d) => `- ${d.naam}: ${d.vraag}`).join('\n') : '-'}\n\n${H.note} ${orDash(e.notitie)}`;
  }

  protected pick(id: string): void {
    const g = this.m.gekozen;
    this.m.gekozen = g.includes(id) ? g.filter((x) => x !== id) : [...g, id];
    this.touch();
  }
}
