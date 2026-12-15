import { Entry, mergeShape } from './storage';

export type Outcome = 'actie' | 'los' | 'weg';

export interface Worry extends Entry {
  tekst: string;
  outcome?: Outcome;
  actie?: string;
  handled?: string;
}

export const WORRY_KEY = 'piekerkwartier';

export function normalizeWorry(raw: Record<string, unknown>): Worry {
  const w = mergeShape<Worry>({ id: '', created: '', tekst: '' }, raw);
  const o = raw['outcome'];
  if (o === 'actie' || o === 'los' || o === 'weg') {
    w.outcome = o;
    w.actie = typeof raw['actie'] === 'string' ? raw['actie'] : '';
    w.handled = typeof raw['handled'] === 'string' ? raw['handled'] : '';
  }
  return w;
}

