import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { currentLocale } from '../core/i18n';
import { isObject, Storage, toDateKey } from '../core/storage';
import { Toast } from '../core/toast';
import { RuledFit } from '../shared/ruled-fit';

interface Backup {
  app: 'piekerpapier';
  versie: 1;
  gemaakt: string;
  data: Record<string, unknown>;
}

/** Storage keys that hold lists, mapped to a readable name. */
const LIST_KEYS: Record<string, string> = {
  'g-schema': $localize`:@@ex.gschema.title:G-schema`,
  piekerkwartier: $localize`:@@ex.piekerkwartier.title:Piekerkwartier`,
  piekerboom: $localize`:@@ex.piekerboom.title:Piekerboom`,
  'gedachten-uitdagen': $localize`:@@ex.uitdagen.title:Gedachten uitdagen`,
  denkfouten: $localize`:@@ex.denkfouten.title:Denkfouten herkennen`,
  taartpunt: $localize`:@@ex.taartpunt.title:Taartpunttechniek`,
  gedragsexperiment: $localize`:@@ex.experiment.title:Gedragsexperiment`,
  stemming: $localize`:@@ex.stemming.title:Stemmingsdagboek`,
  'drie-goede-dingen': $localize`:@@ex.goed.title:Drie goede dingen`,
};

/** Other keys a backup may contain. Anything else in a backup is ignored. */
const OTHER_KEYS = new Set([
  ...Object.keys(LIST_KEYS).map((k) => k + ':concept'),
  'piekerkwartier:instellingen',
  'adem:patroon',
  'adem:minuten',
  'adem:sessies',
  'banner-gesloten',
]);

const MAX_BYTES = 5 * 1024 * 1024;

/** Check a parsed backup and keep only known keys with the right shape. */
function validate(raw: unknown): Backup | null {
  if (!isObject(raw) || raw['app'] !== 'piekerpapier' || raw['versie'] !== 1) return null;
  const made = raw['gemaakt'];
  if (typeof made !== 'string' || Number.isNaN(Date.parse(made)) || !isObject(raw['data'])) return null;
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw['data'])) {
    if (Object.hasOwn(LIST_KEYS, k)) {
      // A list in the wrong shape is skipped; the pages would ignore it anyway.
      if (Array.isArray(v)) data[k] = v.filter(isObject);
    } else if (OTHER_KEYS.has(k)) {
      data[k] = v;
    }
  }
  if (Object.keys(data).length === 0) return null;
  return { app: 'piekerpapier', versie: 1, gemaakt: made, data };
}

@Component({
  selector: 'pp-mijn-gegevens',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RuledFit],
  template: `
    <header class="page-head" ppRuledFit>
      <div class="narrow margin-line">
        <h1 i18n="@@data.title">Mijn gegevens</h1>
        <p class="lead" i18n="@@data.lead">Alles wat je invult staat alleen in deze browser, op dit apparaat. Wij kunnen er niet bij. Iedereen die dit apparaat en deze browser gebruikt, kan het wel zien. Wil je je gegevens bewaren of meenemen naar een ander apparaat? Maak dan een back-up.</p>
      </div>
    </header>

    <div class="narrow section stack">
      <section class="card" aria-labelledby="data-stored">
        <h2 id="data-stored" i18n="@@data.stored">Wat staat er opgeslagen?</h2>
        @if (total() === 0) {
          <p class="muted" i18n="@@data.none">Er zijn nog geen opgeslagen oefeningen.</p>
        } @else {
          <ul class="bars">
            @for (r of rows(); track r.key) {
              <li>
                <span>{{ r.name }}</span>
                <span class="bar" aria-hidden="true"><span [style.width.%]="(r.count / max()) * 100"></span></span>
                <span class="hand">{{ r.count }}</span>
              </li>
            }
          </ul>
        }
        @if (extra() > 0) {
          <p class="small muted extra" i18n="@@data.extra">Daarnaast staan er {{ extra() }} concepten en instellingen opgeslagen.</p>
        }
      </section>

      <section class="card" aria-labelledby="data-backup">
        <h2 id="data-backup" i18n="@@data.backup.title">Back-up maken</h2>
        <p i18n="@@data.backup.text">Je krijgt één bestand met al je gegevens. Bewaar het op een veilige plek: het bevat persoonlijke dingen.</p>
        <button type="button" class="btn pri" (click)="download()" i18n="@@data.backup.button">Back-up downloaden</button>
      </section>

      <section class="card" aria-labelledby="data-restore">
        <h2 id="data-restore" i18n="@@data.restore.title">Back-up terugzetten</h2>
        <p i18n="@@data.restore.text">Kies een back-upbestand van piekerpapier. Wat nu op dit apparaat staat, wordt dan vervangen.</p>
        <label class="btn file">
          <ng-container i18n="@@data.restore.choose">Bestand kiezen</ng-container>
          <input type="file" accept="application/json,.json" (change)="pick($event)" class="sr" />
        </label>
        @if (pending()) {
          <div class="confirm" role="alertdialog" aria-labelledby="restore-q">
            <p id="restore-q" i18n="@@data.restore.confirm">Back-up van <strong>{{ pendingDate() }}</strong> gevonden. Alles op dit apparaat vervangen?</p>
            <div class="row">
              <button type="button" class="btn pri" (click)="restore()" i18n="@@data.restore.yes">Ja, vervangen</button>
              <button type="button" class="btn quiet" (click)="pending.set(null)" i18n="@@common.cancel">Annuleren</button>
            </div>
          </div>
        }
      </section>

      <section class="card danger-zone" aria-labelledby="data-wipe">
        <h2 id="data-wipe" i18n="@@data.wipe.title">Alles wissen</h2>
        <p i18n="@@data.wipe.text">Verwijder al je gegevens van dit apparaat. Dit kun je niet ongedaan maken.</p>
        <div class="row">
          <button type="button" class="btn danger" [class.sure]="sure()" (click)="wipe()">
            @if (sure()) { <ng-container i18n="@@data.wipe.yes">Ja, wis alles</ng-container> } @else { <ng-container i18n="@@data.wipe.button">Alles wissen</ng-container> }
          </button>
          @if (sure()) {
            <button type="button" class="btn quiet" (click)="sure.set(false)" i18n="@@common.cancel">Annuleren</button>
          }
        </div>
      </section>
    </div>
  `,
  styles: `
    h2 { margin-bottom: 10px; }
    .bars { list-style: none; padding: 0; margin: 0; }
    .bars li { display: grid; grid-template-columns: minmax(0, 11em) minmax(0, 1fr) 2.5em; gap: 12px; align-items: center; padding: 6px 0; }
    .bar { height: 12px; background: var(--paper); border-radius: 6px; overflow: hidden; }
    .bar span { display: block; height: 100%; background: var(--pen); border-radius: 6px; }
    .bars .hand { font-size: 24px; color: var(--pen); text-align: end; }
    @media (max-width: 480px) { .bars li { grid-template-columns: minmax(0, 1fr) 2.5em; } .bar { display: none; } }
    .extra { margin: 10px 0 0; }
    .file:focus-within { outline: 3px solid var(--focus); outline-offset: 2px; }
    .confirm { margin-top: 14px; padding: 14px; border-radius: 12px; background: var(--paper); border: 2px solid var(--pen); }
    .danger-zone { border: 2px solid var(--danger); }
  `,
})
export class MijnGegevens {
  private readonly storage = inject(Storage);
  private readonly toast = inject(Toast);
  private readonly version = signal(0);
  protected readonly pending = signal<Backup | null>(null);
  protected readonly sure = signal(false);

  protected readonly rows = computed(() => {
    this.version();
    return Object.entries(LIST_KEYS)
      .map(([key, name]) => {
        const v = this.storage.get<unknown>(key, []);
        return { key, name, count: Array.isArray(v) ? v.length : 0 };
      })
      .filter((r) => r.count > 0);
  });
  protected readonly total = computed(() => this.rows().reduce((a, r) => a + r.count, 0));
  protected readonly extra = computed(() => {
    this.version();
    return this.storage.keys().filter((k) => OTHER_KEYS.has(k) && k !== 'banner-gesloten').length;
  });
  protected readonly max = computed(() => Math.max(1, ...this.rows().map((r) => r.count)));
  protected readonly pendingDate = computed(() => {
    const p = this.pending();
    return p ? new Intl.DateTimeFormat(currentLocale().code, { dateStyle: 'long', timeStyle: 'short' }).format(new Date(p.gemaakt)) : '';
  });

  protected download(): void {
    const backup: Backup = { app: 'piekerpapier', versie: 1, gemaakt: new Date().toISOString(), data: this.storage.exportAll() };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `piekerpapier-backup-${toDateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.toast.show($localize`:@@data.toast.downloaded:Back-up gedownload`);
  }

  protected async pick(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const invalid = $localize`:@@data.toast.invalid:Dit is geen geldige back-up van piekerpapier`;
    if (file.size > MAX_BYTES) {
      this.toast.show(invalid);
      return;
    }
    try {
      const backup = validate(JSON.parse(await file.text()));
      if (!backup) throw new Error('invalid');
      this.pending.set(backup);
    } catch {
      this.toast.show(invalid);
    }
  }

  protected restore(): void {
    const p = this.pending();
    if (!p) return;
    const ok = this.storage.replaceAll(p.data);
    this.pending.set(null);
    this.version.update((v) => v + 1);
    this.toast.show(ok ? $localize`:@@data.toast.restored:Back-up teruggezet` : $localize`:@@data.toast.restoreFailed:Terugzetten is mislukt. Je oude gegevens zijn bewaard.`);
  }

  protected wipe(): void {
    if (!this.sure()) {
      this.sure.set(true);
      return;
    }
    this.storage.clearAll();
    this.sure.set(false);
    this.version.update((v) => v + 1);
    this.toast.show($localize`:@@data.toast.wiped:Alles is gewist`);
  }
}
