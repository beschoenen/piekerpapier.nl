import { Routes } from '@angular/router';
import { exercise } from './core/exercises';
import { SeoData } from './core/seo';

const SUFFIX = ' · Piekerpapier';

/** Route for an exercise page: title and description come from the exercise metadata. */
function ex(slug: string, load: Routes[number]['loadComponent']): Routes[number] {
  const e = exercise(slug);
  const data: SeoData = { description: e.description };
  return { path: slug, title: e.title + SUFFIX, data, loadComponent: load };
}

export const routes: Routes = [
  {
    path: '',
    title: $localize`:@@route.home.title:Piekerpapier · gratis oefeningen tegen piekeren`,
    data: { description: $localize`:@@route.home.desc:Gratis zelfhulpoefeningen tegen piekeren: G-schema, piekerkwartier, gedachten uitdagen, ademhaling en meer. Zonder account, en alles blijft privé op je eigen apparaat.` } satisfies SeoData,
    loadComponent: () => import('./pages/home').then((m) => m.Home),
  },
  ex('piekerkwartier', () => import('./pages/piekerkwartier').then((m) => m.Piekerkwartier)),
  ex('piekerboom', () => import('./pages/piekerboom').then((m) => m.Piekerboom)),
  ex('g-schema', () => import('./pages/g-schema').then((m) => m.GSchema)),
  ex('gedachten-uitdagen', () => import('./pages/gedachten-uitdagen').then((m) => m.GedachtenUitdagen)),
  ex('denkfouten', () => import('./pages/denkfouten').then((m) => m.Denkfouten)),
  ex('taartpunt', () => import('./pages/taartpunt').then((m) => m.Taartpunt)),
  ex('gedragsexperiment', () => import('./pages/gedragsexperiment').then((m) => m.Gedragsexperiment)),
  ex('ademhaling', () => import('./pages/ademhaling').then((m) => m.Ademhaling)),
  ex('5-4-3-2-1', () => import('./pages/grounding').then((m) => m.Grounding)),
  ex('stemmingsdagboek', () => import('./pages/stemmingsdagboek').then((m) => m.Stemmingsdagboek)),
  ex('drie-goede-dingen', () => import('./pages/drie-goede-dingen').then((m) => m.DrieGoedeDingen)),
  {
    path: 'mijn-gegevens',
    title: $localize`:@@route.data.title:Mijn gegevens` + SUFFIX,
    data: { description: $localize`:@@route.data.desc:Bekijk, bewaar of wis je gegevens. Alles wat je invult op piekerpapier staat alleen in je eigen browser.` } satisfies SeoData,
    loadComponent: () => import('./pages/mijn-gegevens').then((m) => m.MijnGegevens),
  },
  {
    path: 'over',
    title: $localize`:@@route.about.title:Over en hulp` + SUFFIX,
    data: { description: $localize`:@@route.about.desc:Over piekerpapier, hoe we met je privacy omgaan, en waar je terechtkunt als het niet goed gaat.` } satisfies SeoData,
    loadComponent: () => import('./pages/over').then((m) => m.Over),
  },
  {
    path: '**',
    title: $localize`:@@route.notFound.title:Pagina niet gevonden` + SUFFIX,
    data: { noindex: true } satisfies SeoData,
    loadComponent: () => import('./pages/niet-gevonden').then((m) => m.NietGevonden),
  },
];
