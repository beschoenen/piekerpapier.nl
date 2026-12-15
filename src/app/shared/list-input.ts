import { ChangeDetectionStrategy, Component, input, linkedSignal, model } from '@angular/core';

/** Editable list of short text lines. */
@Component({
  selector: 'pp-list-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (item of value(); track $index) {
        <li>
          <span class="dot" aria-hidden="true"></span>
          <span class="t">{{ item }}</span>
          <button type="button" class="x" (click)="removeAt($index)" [attr.aria-label]="removeLabel + ' ' + item">&times;</button>
        </li>
      }
    </ul>
    <div class="add">
      <input type="text" [placeholder]="placeholder()" [value]="draft()" [attr.aria-label]="label()"
             (input)="$event.stopPropagation(); draft.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); add()" />
      <button type="button" class="btn sm" (click)="add()" i18n="@@list.add">Toevoegen</button>
    </div>
  `,
  styles: `
    ul { list-style: none; margin: 0 0 8px; padding: 0; }
    li { display: flex; align-items: center; gap: 10px; padding: 4px 0; border-bottom: 1px dashed var(--rule); }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--pen); flex: none; }
    .t { flex: 1; overflow-wrap: anywhere; }
    .x { width: 44px; height: 44px; flex: none; border: 0; background: none; color: var(--muted); font-size: 22px; cursor: pointer; border-radius: 50%; }
    .x:hover { color: var(--danger); }
    .add { display: flex; flex-wrap: wrap; gap: 8px; }
    .add input { flex: 1 1 160px; }
  `,
})
export class ListInput {
  readonly value = model<string[]>([]);
  readonly placeholder = input('');
  readonly label = input('');
  protected readonly removeLabel = $localize`:@@list.remove:Verwijder:`;
  /** Half-typed text. Cleared when another entry is loaded. */
  protected readonly draft = linkedSignal({ source: this.value, computation: () => '' });

  protected add(): void {
    const v = this.draft().trim();
    if (!v) return;
    this.value.set([...this.value(), v]);
    this.draft.set('');
  }

  protected removeAt(i: number): void {
    this.value.set(this.value().filter((_, j) => j !== i));
  }
}
