import { computed, Directive, inject, signal } from '@angular/core';
import { SavedItem } from '../shared/saved-list';
import { deepCopy, Entry, EntryStore, mergeShape, newId, scrollTop, Storage } from './storage';
import { copyText, Toast } from './toast';

const T = {
  draft: $localize`:@@form.status.draft:Concept wordt vanzelf bewaard`,
  changed: $localize`:@@form.status.changed:Wijzigingen nog niet opgeslagen`,
  saved: $localize`:@@form.status.saved:Opgeslagen`,
  fresh: $localize`:@@form.status.new:Nieuw, leeg formulier`,
  opened: $localize`:@@form.status.opened:Geopend`,
  saveFailed: $localize`:@@form.toast.saveFailed:Opslaan lukt niet in deze browser`,
  removed: $localize`:@@form.toast.removed:Verwijderd`,
  copied: $localize`:@@form.toast.copied:Gekopieerd`,
  copyFailed: $localize`:@@form.toast.copyFailed:Kopiëren lukt niet in deze browser`,
};

/**
 * Shared behaviour for exercises that are a form with saved entries:
 * autosaved draft, save, open, new, delete and copy as text.
 *
 * Subclasses pass a module-level `blank` function, so nothing runs against
 * subclass fields before they are initialised.
 */
@Directive()
export abstract class FormExercise<E extends Entry> {
  protected readonly toast = inject(Toast);
  protected readonly store: EntryStore<E>;
  /** The entry being edited. Mutated in place by the template. */
  protected m: E;
  /** Bumped on every edit, so computed values can follow the form. */
  protected readonly rev = signal(0);
  protected readonly activeId = signal<string | null>(null);
  protected readonly status = signal(T.draft);

  protected readonly saved = computed<SavedItem[]>(() =>
    this.store.items().map((e) => ({ id: e.id, title: this.titleOf(e), sub: this.subOf(e) })),
  );

  constructor(
    key: string,
    private readonly blank: () => E,
    normalize: (raw: Record<string, unknown>, blank: E) => E = (raw, b) => mergeShape(b, raw),
  ) {
    this.store = new EntryStore<E>(inject(Storage), key, (raw) => normalize(raw, blank()));
    const draft = this.store.loadDraft();
    this.m = draft ?? blank();
    this.activeId.set(draft && this.store.find(draft.id) ? draft.id : null);
  }

  protected abstract titleOf(e: E): string;
  protected abstract subOf(e: E): string;
  protected abstract toText(e: E): string;
  /** Return an error message when the entry cannot be saved yet. */
  protected validate(_e: E): string | null {
    return null;
  }

  touch(): void {
    this.rev.update((v) => v + 1);
    this.store.saveDraft(this.m);
    this.status.set(this.activeId() ? T.changed : T.draft);
  }

  save(): void {
    const err = this.validate(this.m);
    if (err) {
      this.toast.show(err);
      return;
    }
    if (!this.store.find(this.m.id) || !this.m.created) this.m.created = new Date().toISOString();
    if (!this.store.upsert(deepCopy(this.m))) {
      this.toast.show(T.saveFailed);
      return;
    }
    this.activeId.set(this.m.id);
    this.store.saveDraft(this.m);
    this.status.set(T.saved);
    this.toast.show(T.saved);
  }

  startNew(): void {
    this.m = this.blank();
    this.activeId.set(null);
    this.store.clearDraft();
    this.rev.update((v) => v + 1);
    this.status.set(T.fresh);
    scrollTop();
  }

  open(id: string): void {
    const e = this.store.find(id);
    if (!e) return;
    this.m = deepCopy(e);
    this.activeId.set(id);
    this.store.saveDraft(this.m);
    this.rev.update((v) => v + 1);
    this.status.set(T.opened);
    scrollTop();
  }

  remove(id: string): void {
    this.store.remove(id);
    if (this.activeId() === id) {
      // Keep the text on screen as a new, unsaved draft.
      this.activeId.set(null);
      this.m = { ...this.m, id: newId(), created: '' };
      this.store.saveDraft(this.m);
      this.status.set(T.draft);
    }
    this.toast.show(T.removed);
  }

  async copy(): Promise<void> {
    const ok = await copyText(this.toText(this.m));
    this.toast.show(ok ? T.copied : T.copyFailed);
  }
}

/** Format an optional text for plain-text export. */
export function orDash(s: string | undefined | null): string {
  return s && s.trim() ? s.trim() : '-';
}

export function shorten(s: string, n = 70): string {
  const t = (s || '').trim().replace(/\s+/g, ' ');
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}

/** Shared texts used on several pages. */
export const COMMON = {
  save: $localize`:@@common.save:Opslaan`,
  copy: $localize`:@@common.copy:Kopieer als tekst`,
  saved: T.saved,
  saveFailed: T.saveFailed,
  copied: T.copied,
  copyFailed: T.copyFailed,
  removed: T.removed,
};
