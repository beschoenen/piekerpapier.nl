import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'pp-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 24 24" [attr.width]="size()" [attr.height]="size()" aria-hidden="true">
    <path [attr.d]="d()" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>`,
  styles: `:host { display: inline-flex; } svg { display: block; }`,
})
export class Icon {
  readonly d = input.required<string>();
  readonly size = input(28);
}
