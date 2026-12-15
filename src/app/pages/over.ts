import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT_EMAIL, REPO_URL, SITE_OWNER } from '../core/i18n';
import { RuledFit } from '../shared/ruled-fit';

@Component({
  selector: 'pp-over',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RuledFit],
  template: `
    <header class="page-head" ppRuledFit>
      <div class="narrow margin-line">
        <h1 i18n="@@about.title">Over en hulp</h1>
        <p class="lead" i18n="@@about.lead">Piekerpapier is een verzameling zelfhulpoefeningen. Het kan je helpen je gedachten te ordenen. Het is geen behandeling en geen vervanging voor hulp van een professional.</p>
      </div>
    </header>

    <div class="narrow section stack">
      <section class="card help" aria-labelledby="about-help">
        <h2 id="about-help" i18n="@@about.help.title">Hulp nodig?</h2>
        <ul>
          <li i18n="@@about.help.112"><strong>Direct gevaar:</strong> bel <strong>112</strong>.</li>
          <li i18n="@@about.help.113"><strong>Denk je aan zelfmoord?</strong> Bel gratis 113 of 0800-0113, of chat via <a href="https://www.113.nl" rel="noopener">113.nl</a>. Dag en nacht bereikbaar, anoniem.</li>
          <li i18n="@@about.help.luisterlijn"><strong>Behoefte aan een luisterend oor?</strong> Bel De Luisterlijn: 088 0767 000, dag en nacht.</li>
          <li i18n="@@about.help.gp"><strong>Klachten die blijven of erger worden?</strong> Neem contact op met je huisarts. Buiten kantoortijden: de huisartsenpost.</li>
        </ul>
      </section>

      <section id="privacy" aria-labelledby="about-privacy">
        <h2 id="about-privacy" i18n="@@about.privacy.title">Privacy</h2>
        <p i18n="@@about.privacy.text">Alles wat je invult blijft in de opslag van je eigen browser (localStorage), op dit apparaat. Er is geen account en geen database. Wat je invult, wordt nooit naar een server gestuurd.</p>
        <ul>
          <li i18n="@@about.privacy.cookies">We gebruiken geen cookies, geen analytics en geen trackers.</li>
          <li i18n="@@about.privacy.local">Lettertypen en afbeeldingen komen van deze site zelf. Er worden geen externe diensten geladen.</li>
          <li i18n="@@about.privacy.host">De site staat bij Cloudflare. Cloudflare verwerkt technische gegevens, zoals je IP-adres, om de site te leveren en te beveiligen. Wat je invult, komt daar nooit.</li>
          <li i18n="@@about.privacy.device">Je gegevens zijn alleen op dit apparaat en in deze browser te zien. Deel je je apparaat met anderen? Wis dan je gegevens na gebruik.</li>
          <li i18n="@@about.privacy.backup">Wis je je browsergegevens, of gebruik je een privévenster? Dan ben je je invoer kwijt. Maak daarom af en toe een back-up via <a routerLink="/mijn-gegevens">Mijn gegevens</a>.</li>
        </ul>
        @if (owner || email) {
          <p class="contact"><ng-container i18n="@@about.privacy.owner">Verantwoordelijk voor deze site:</ng-container> {{ owner }} @if (email) { &middot; <a [href]="'mailto:' + email">{{ email }}</a> }</p>
        }
      </section>

      <section aria-labelledby="about-ex">
        <h2 id="about-ex" i18n="@@about.ex.title">Over de oefeningen</h2>
        <p i18n="@@about.ex.text">De oefeningen zijn gebaseerd op bekende technieken uit de cognitieve gedragstherapie (CGT) en ontspanningsoefeningen. Ze werken het best als je ze regelmatig doet. Werk je met een psycholoog of therapeut? Neem je ingevulde oefeningen dan mee: bij de meeste oefeningen kun je je invoer kopiëren als tekst.</p>
      </section>

      <section id="open-source" aria-labelledby="about-os">
        <h2 id="about-os" i18n="@@about.os.title">Open source</h2>
        <p i18n="@@about.os.text">De code van piekerpapier is open source. Iedereen kan meekijken hoe het werkt en controleren dat er niets wordt verstuurd.</p>
        @if (repo) {
          <p><a [href]="repo" rel="noopener" i18n="@@about.os.link">Bekijk de code</a></p>
        }
      </section>
    </div>
  `,
  styles: `
    h2 { margin-bottom: 10px; }
    ul { padding-left: 20px; margin: 0; }
    li { margin-bottom: 8px; }
    .help { border: 2px solid var(--danger); }
    .contact { margin-top: 12px; }
  `,
})
export class Over {
  protected readonly owner = SITE_OWNER;
  protected readonly email = CONTACT_EMAIL;
  protected readonly repo = REPO_URL;
}
