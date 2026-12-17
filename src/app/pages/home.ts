import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category, CATEGORIES, EXERCISES } from '../core/exercises';
import { Icon } from '../shared/icon';

@Component({
  selector: 'pp-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon],
  template: `
    <section class="hero">
      <div class="wrap grid">
        <div class="intro">
          <h1 i18n="@@home.title">Haal het uit je hoofd. Zet het op papier.</h1>
          <p class="lead" i18n="@@home.lead">
            Korte oefeningen uit de cognitieve gedragstherapie, om piekergedachten te ordenen, te onderzoeken en los te laten.
            Gratis, zonder account, en alles blijft op jouw apparaat.
          </p>
          <div class="row">
            <a routerLink="/g-schema" class="btn pri" i18n="@@home.cta.gschema">Begin met een G-schema</a>
            <a routerLink="/ademhaling" class="btn" i18n="@@home.cta.breathe">Eerst even rustig ademen</a>
          </div>
        </div>

        <div class="sheet ruled" aria-hidden="true" data-nosnippet>
          <span class="clip"></span>
          <p class="hand l1"><s i18n="@@home.sheet.1">Wat als het morgen helemaal misgaat?</s></p>
          <p class="hand l2" i18n="@@home.sheet.2">Wat weet ik echt?</p>
          <p class="hand" i18n="@@home.sheet.3">&#10003; Ik heb me goed voorbereid</p>
          <p class="hand" i18n="@@home.sheet.4">&#10003; Vorige keer ging het ook prima</p>
          <p class="hand l5"><span class="mark" i18n="@@home.sheet.5">Ik kan het aan.</span></p>
          <p class="tag hand" i18n="@@home.sheet.tag">geloof ik nu 70%</p>
        </div>
      </div>
    </section>

    @for (cat of categories; track cat.id) {
      <section class="cat wrap" [id]="cat.id" [attr.aria-labelledby]="'cat-' + cat.id">
        <div class="cat-head">
          <h2 [id]="'cat-' + cat.id">{{ cat.title }}</h2>
          <p class="muted">{{ cat.intro }}</p>
        </div>
        <ul class="cards">
          @for (ex of byCat(cat.id); track ex.slug) {
            <li>
              <a class="ex" [routerLink]="'/' + ex.slug">
                <span class="ico" aria-hidden="true"><pp-icon [d]="ex.icon" /></span>
                <span class="txt">
                  <strong>{{ ex.title }}</strong>
                  <span>{{ ex.short }}</span>
                </span>
                <span class="hand min">{{ ex.minutes }}</span>
              </a>
            </li>
          }
        </ul>
      </section>
    }

    <section class="wrap note" aria-labelledby="how-title">
      <div class="card">
        <h2 id="how-title" i18n="@@home.how.title">Zo werkt het</h2>
        <ol class="how">
          <li><span class="hand n" aria-hidden="true">1</span><p i18n="@@home.how.1">Kies een oefening die past bij wat er nu speelt.</p></li>
          <li><span class="hand n" aria-hidden="true">2</span><p i18n="@@home.how.2">Vul in wat je kwijt wilt. Bij de meeste oefeningen wordt je concept vanzelf bewaard in je browser.</p></li>
          <li><span class="hand n" aria-hidden="true">3</span><p i18n="@@home.how.3">Sla op, kijk later terug, of kopieer het als tekst voor je behandelaar.</p></li>
        </ol>
      </div>
    </section>
  `,
  styles: `
    .hero { padding: 40px 0 36px; background: var(--sheet); }
    .grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 40px; align-items: center; }
    .lead { font-size: 19px; max-width: 54ch; margin: 18px 0 24px; }
    /*
     * Ruled sheet: every line box is one 32px row and the padding is one row on top and one empty row at the bottom,
     * so the sheet always shows whole rows. Caveat (ascender .96em, descender .3em) is moved down so each baseline
     * sits 2px above its ruled line, as in the exercise header.
     */
    .sheet { position: relative; padding: 32px 22px 32px 58px; border-radius: 6px; box-shadow: 0 18px 40px rgb(20 30 80 / .16); transform: rotate(1.2deg); }
    .sheet::before { content: ''; position: absolute; top: 0; bottom: 0; left: 38px; width: 2px; background: var(--margin); }
    .sheet p { margin: 0; line-height: 32px; font-size: 27px; color: var(--pen); position: relative; top: 5px; }
    .l1 { color: var(--muted) !important; }
    .l2, .l5 { margin-top: 32px !important; }
    .l5 { color: var(--ink) !important; }
    .clip { position: absolute; top: -14px; left: 50%; width: 90px; height: 26px; margin-left: -45px; background: color-mix(in srgb, var(--marker) 70%, transparent); transform: rotate(-3deg); }
    .tag { text-align: end; color: var(--danger) !important; font-size: 22px !important; transform: rotate(-4deg); top: 6.5px !important; }
    @media (max-width: 820px) { .grid { grid-template-columns: minmax(0, 1fr); gap: 32px; } }

    .cat { padding-top: 44px; }
    .cat-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; margin-bottom: 16px; padding-bottom: 10px; border-bottom: 2px solid var(--ink); }
    .cat-head p { margin: 0; }
    .cards { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 14px; }
    .ex { height: 100%; display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 6px 14px; padding: 18px; border-radius: var(--radius); background: var(--sheet); color: var(--ink); text-decoration: none; border: 2px solid transparent; transition: border-color .15s, transform .15s; }
    .ex:hover { border-color: var(--pen); transform: translateY(-2px); }
    .ico { grid-row: span 2; width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; background: var(--paper); color: var(--pen); }
    .txt { display: grid; gap: 4px; }
    .txt strong { font-size: 19px; }
    .txt span { color: var(--muted); font-size: 15px; line-height: 1.45; }
    .min { color: var(--pen); font-size: 21px; }

    .note { padding-top: 48px; }
    .how { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 16px; margin: 14px 0 0; }
    .how p { margin: 0; }
    .n { font-size: 40px; line-height: 1; color: var(--pen); }
  `,
})
export class Home {
  protected readonly categories = CATEGORIES;
  protected byCat(id: Category) {
    return EXERCISES.filter((e) => e.category === id);
  }
}
