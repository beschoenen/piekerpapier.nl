import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';

export interface SavedItem {
  id: string;
  title: string;
  sub: string;
}

/** List of saved entries with open and two-step delete. */
@Component({
  selector: 'pp-saved-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section" [attr.aria-labelledby]="hid">
      <div class="section-title">
        <h2 [id]="hid">{{ heading() }}</h2>
        <span class="hand count">{{ items().length }}</span>
      </div>
      @if (items().length === 0) {
        <p class="muted">{{ empty() }}</p>
      } @else {
        <ul>
          @for (it of items(); track it.id) {
            <li [class.active]="it.id === activeId()" [attr.aria-current]="it.id === activeId() ? 'true' : null">
              <div class="txt">
                <strong>{{ it.title || untitled }}</strong>
                <span class="muted small">{{ it.sub }}</span>
              </div>
              <div class="row">
                @if (openable()) {
                  <button type="button" class="btn sm quiet" (click)="open.emit(it.id)" i18n="@@saved.open">Openen</button>
                }
                <button type="button" class="btn sm danger" [class.sure]="confirm() === it.id" (click)="del(it.id)">
                  @if (confirm() === it.id) {
                    <ng-container i18n="@@saved.sure">Zeker weten?</ng-container>
                  } @else {
                    <ng-container i18n="@@saved.delete">Verwijderen</ng-container>
                  }
                </button>
              </div>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; padding: 12px 0; border-top: 1px solid var(--rule); }
    li.active strong { background: linear-gradient(var(--mark-gap) 55%, var(--marker) 55%); color: var(--marker-ink); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
    .txt { flex: 1 1 240px; display: grid; }
    .count { font-size: 26px; color: var(--pen); }
  `,
})
export class SavedList {
  readonly items = input.required<SavedItem[]>();
  readonly heading = input($localize`:@@saved.heading:Opgeslagen`);
  readonly empty = input($localize`:@@saved.empty:Nog niets opgeslagen.`);
  readonly activeId = input<string | null>(null);
  readonly openable = input(true);
  readonly open = output<string>();
  readonly remove = output<string>();

  protected readonly untitled = $localize`:@@saved.untitled:Zonder titel`;
  protected readonly hid = 'saved-' + Math.random().toString(36).slice(2, 8);
  protected readonly confirm = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected del(id: string): void {
    clearTimeout(this.timer);
    if (this.confirm() === id) {
      this.confirm.set(null);
      this.remove.emit(id);
    } else {
      this.confirm.set(id);
      // Ask again if the user does not confirm within a few seconds.
      this.timer = setTimeout(() => this.confirm.set(null), 4000);
    }
  }
}
