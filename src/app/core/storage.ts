import { DestroyRef, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { currentLocale } from './i18n';

const PREFIX = 'pp:';

/** True in a browser, false during prerendering. */
export const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

/**
 * Thin wrapper around localStorage. All data stays in the user's browser.
 * Every call is wrapped in try/catch because storage can be blocked, full or absent.
 */
@Injectable({ providedIn: 'root' })
export class Storage {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  set(key: string, value: unknown): boolean {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  }

  keys(): string[] {
    try {
      return Object.keys(localStorage)
        .filter((k) => k.startsWith(PREFIX))
        .map((k) => k.slice(PREFIX.length));
    } catch {
      return [];
    }
  }

  exportAll(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const k of this.keys()) out[k] = this.get<unknown>(k, null);
    return out;
  }

  /**
   * Replace all data. If a write fails (for example when storage is full),
   * the previous data is put back and the result is false.
   */
  replaceAll(data: Record<string, unknown>): boolean {
    const snapshot = this.exportAll();
    this.clearAll();
    for (const [k, v] of Object.entries(data)) {
      if (!this.set(k, v)) {
        this.clearAll();
        for (const [sk, sv] of Object.entries(snapshot)) this.set(sk, sv);
        return false;
      }
    }
    return true;
  }

  clearAll(): void {
    for (const k of this.keys()) this.remove(k);
  }

  /** Call `fn` when another tab changes `key`. Returns a function that stops listening. */
  watch(key: string, fn: () => void): () => void {
    if (!isBrowser) return () => {};
    const handler = (e: StorageEvent) => {
      if (e.key === null || e.key === PREFIX + key) fn();
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }
}

export interface Entry {
  id: string;
  created: string;
}

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * A persisted list of entries for one exercise, plus an autosaved draft.
 * Stored data is normalised on read, so old or damaged data cannot break a page.
 * Writes re-read storage first, so two open tabs do not overwrite each other.
 */
export class EntryStore<T extends Entry> {
  readonly items: WritableSignal<T[]>;

  constructor(
    private readonly storage: Storage,
    private readonly key: string,
    private readonly normalize: (raw: Record<string, unknown>) => T,
  ) {
    this.items = signal(this.read());
    const stop = storage.watch(key, () => this.items.set(this.read()));
    try {
      inject(DestroyRef).onDestroy(stop);
    } catch {
      /* created outside an injection context: nothing to clean up */
    }
  }

  private read(): T[] {
    const raw = this.storage.get<unknown>(this.key, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(isObject).filter((x) => typeof x['id'] === 'string').map((x) => this.normalize(x));
  }

  private write(list: T[]): boolean {
    this.items.set(list);
    return this.storage.set(this.key, list);
  }

  upsert(entry: T): boolean {
    const list = this.read().filter((x) => x.id !== entry.id);
    list.unshift(entry);
    return this.write(list);
  }

  remove(id: string): void {
    this.write(this.read().filter((x) => x.id !== id));
  }

  find(id: string): T | undefined {
    return this.items().find((x) => x.id === id);
  }

  loadDraft(): T | null {
    const raw = this.storage.get<unknown>(this.key + ':concept', null);
    return isObject(raw) && typeof raw['id'] === 'string' ? this.normalize(raw) : null;
  }

  saveDraft(entry: T): void {
    this.storage.set(this.key + ':concept', entry);
  }

  clearDraft(): void {
    this.storage.remove(this.key + ':concept');
  }
}

/** Merge stored data over a blank entry, keeping only fields of the right type. */
export function mergeShape<T extends object>(blank: T, raw: Record<string, unknown>): T {
  const out = { ...blank } as Record<string, unknown>;
  for (const [k, def] of Object.entries(blank)) {
    const v = raw[k];
    if (v === undefined) continue;
    if (Array.isArray(def) ? Array.isArray(v) : typeof v === typeof def && (def === null || !isObject(def) || isObject(v))) {
      out[k] = v;
    }
  }
  return out as T;
}

export function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return Date.now().toString(36) + Math.random().toString(36).slice(2).padEnd(8, '0');
  }
}

/** Today's date in local time, as YYYY-MM-DD. */
export function today(): string {
  return toDateKey(new Date());
}

export function toDateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Parse YYYY-MM-DD as a local date (not UTC). */
export function fromDateKey(s: string): Date {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
}

export function niceDate(s: string): string {
  if (!s) return '';
  const d = fromDateKey(s);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(currentLocale().code, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

export function deepCopy<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Scroll to the top, without animation when the user prefers reduced motion. */
export function scrollTop(): void {
  if (!isBrowser) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}
