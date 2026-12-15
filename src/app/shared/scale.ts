import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

let uid = 0;

/** Labelled range slider with a visible value. */
@Component({
  selector: 'pp-scale',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="lbl" [for]="id">{{ label() }}</label>
    <div class="rng">
      <span class="end small muted">{{ low() }}</span>
      <input type="range" [id]="id" [min]="min()" [max]="max()" [step]="step()" [value]="value()"
             (input)="value.set(+$any($event.target).value)" />
      <span class="end small muted">{{ high() }}</span>
      <output [for]="id" class="hand">{{ value() }}{{ unit() }}</output>
    </div>
  `,
  styles: `
    :host { display: block; margin-top: 12px; }
    .lbl { font-weight: 600; font-size: 15px; }
    .rng { display: flex; align-items: center; gap: 10px; }
    .rng input { flex: 1; }
    output { width: 3.2em; text-align: end; font-size: 26px; color: var(--pen); }
    @media (max-width: 420px) { .end { display: none; } }
  `,
})
export class Scale {
  readonly label = input('');
  readonly min = input(0);
  readonly max = input(100);
  readonly step = input(5);
  readonly unit = input('%');
  readonly low = input('');
  readonly high = input('');
  readonly value = model(50);
  protected readonly id = 'scale-' + ++uid;
}
