import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'pp-niet-gevonden',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="narrow section box">
      <p class="hand big" i18n="@@nf.hand">Hm, dit blaadje is leeg.</p>
      <h1 i18n="@@nf.title">Pagina niet gevonden</h1>
      <p i18n="@@nf.text">Deze pagina bestaat niet (meer). Je gegevens zijn er nog gewoon.</p>
      <a routerLink="/" class="btn pri" i18n="@@nf.home">Naar alle oefeningen</a>
    </div>
  `,
  styles: `
    .box { padding-block: 60px; }
    .big { font-size: 34px; color: var(--pen); margin: 0 0 8px; }
    h1 { margin-bottom: 12px; }
  `,
})
export class NietGevonden {}
