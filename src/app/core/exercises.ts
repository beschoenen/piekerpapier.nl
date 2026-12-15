export type Category = 'piekeren' | 'gedachten' | 'rust' | 'bijhouden';

export interface Exercise {
  slug: string;
  title: string;
  short: string;
  /** Longer text for search engines and link previews. */
  description: string;
  minutes: string;
  category: Category;
  /** Single SVG path on a 24x24 grid, drawn as a stroke. */
  icon: string;
}

export const CATEGORIES: { id: Category; title: string; intro: string }[] = [
  { id: 'piekeren', title: $localize`:@@cat.piekeren.title:Rond piekeren`, intro: $localize`:@@cat.piekeren.intro:Geef je zorgen een plek en een tijd.` },
  { id: 'gedachten', title: $localize`:@@cat.gedachten.title:Gedachten onderzoeken`, intro: $localize`:@@cat.gedachten.intro:Kijk of je gedachten kloppen en of ze je helpen.` },
  { id: 'rust', title: $localize`:@@cat.rust.title:Tot rust komen`, intro: $localize`:@@cat.rust.intro:Korte oefeningen voor als het druk is in je hoofd.` },
  { id: 'bijhouden', title: $localize`:@@cat.bijhouden.title:Bijhouden`, intro: $localize`:@@cat.bijhouden.intro:Zie hoe het met je gaat over dagen en weken.` },
];

export const EXERCISES: Exercise[] = [
  {
    slug: 'piekerkwartier',
    title: $localize`:@@ex.piekerkwartier.title:Piekerkwartier`,
    short: $localize`:@@ex.piekerkwartier.short:Parkeer je zorgen overdag en kijk er op een vast moment naar.`,
    description: $localize`:@@ex.piekerkwartier.desc:Plan een vast piekermoment van een kwartier. Parkeer je zorgen overdag in een lijst en loop ze met een timer door. Gratis en privé.`,
    minutes: $localize`:@@ex.piekerkwartier.min:15 min`,
    category: 'piekeren',
    icon: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2',
  },
  {
    slug: 'piekerboom',
    title: $localize`:@@ex.piekerboom.title:Piekerboom`,
    short: $localize`:@@ex.piekerboom.short:Kun je er iets aan doen? Maak een plan of laat het los.`,
    description: $localize`:@@ex.piekerboom.desc:Volg de piekerboom stap voor stap: kun je iets aan je zorg doen? Maak dan een plan. Kun je er niets aan doen? Laat het dan los.`,
    minutes: $localize`:@@ex.piekerboom.min:5 min`,
    category: 'piekeren',
    icon: 'M12 21v-8M12 13L6 7M12 13l6-6M4 5h4M16 5h4M12 13V4',
  },
  {
    slug: 'g-schema',
    title: $localize`:@@ex.gschema.title:G-schema`,
    short: $localize`:@@ex.gschema.short:Zet een situatie op een rij: gebeurtenis, gedachten, gevoelens, gedrag, gevolgen.`,
    description: $localize`:@@ex.gschema.desc:Vul online een G-schema in (5G-schema): gebeurtenis, gedachten, gevoelens, gedrag en gevolgen. Met helpende gedachte. Gratis en privé.`,
    minutes: $localize`:@@ex.gschema.min:10 min`,
    category: 'gedachten',
    icon: 'M5 6h14M5 12h14M5 18h9',
  },
  {
    slug: 'gedachten-uitdagen',
    title: $localize`:@@ex.uitdagen.title:Gedachten uitdagen`,
    short: $localize`:@@ex.uitdagen.short:Weeg bewijs voor en tegen en vind een gedachte die beter klopt.`,
    description: $localize`:@@ex.uitdagen.desc:Daag een negatieve gedachte uit: zet bewijs voor en tegen op een rij, beantwoord vragen en vind een realistischere gedachte.`,
    minutes: $localize`:@@ex.uitdagen.min:10 min`,
    category: 'gedachten',
    icon: 'M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8',
  },
  {
    slug: 'denkfouten',
    title: $localize`:@@ex.denkfouten.title:Denkfouten herkennen`,
    short: $localize`:@@ex.denkfouten.short:Herken de valkuilen waar je gedachten vaak in stappen.`,
    description: $localize`:@@ex.denkfouten.desc:Elf veelvoorkomende denkfouten met uitleg, voorbeelden en een tegenvraag. Herken welke denkfouten in jouw gedachte zitten.`,
    minutes: $localize`:@@ex.denkfouten.min:5 min`,
    category: 'gedachten',
    icon: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M14.5 14.5L20 20',
  },
  {
    slug: 'taartpunt',
    title: $localize`:@@ex.taartpunt.title:Taartpunttechniek`,
    short: $localize`:@@ex.taartpunt.short:Verdeel de verantwoordelijkheid eerlijk over alles wat meespeelde.`,
    description: $localize`:@@ex.taartpunt.desc:Voel je je schuldig of verantwoordelijk? Verdeel met de taartpunttechniek de verantwoordelijkheid over alle oorzaken en zie je eigen deel.`,
    minutes: $localize`:@@ex.taartpunt.min:10 min`,
    category: 'gedachten',
    icon: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z',
  },
  {
    slug: 'gedragsexperiment',
    title: $localize`:@@ex.experiment.title:Gedragsexperiment`,
    short: $localize`:@@ex.experiment.short:Test een voorspelling in het echt en kijk wat er gebeurt.`,
    description: $localize`:@@ex.experiment.desc:Test een angstige voorspelling met een gedragsexperiment. Plan het experiment, voer het uit en vergelijk de uitkomst met je voorspelling.`,
    minutes: $localize`:@@ex.experiment.min:10 min`,
    category: 'gedachten',
    icon: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9',
  },
  {
    slug: 'ademhaling',
    title: $localize`:@@ex.adem.title:Ademhaling`,
    short: $localize`:@@ex.adem.short:Adem rustig mee met een cirkel die groter en kleiner wordt.`,
    description: $localize`:@@ex.adem.desc:Een rustige ademhalingsoefening: adem mee met een cirkel. Kies rustig ademen, vierkant ademen of 4-7-8, voor 1, 3 of 5 minuten.`,
    minutes: $localize`:@@ex.adem.min:1 tot 5 min`,
    category: 'rust',
    icon: 'M3 9c3-3 6 3 9 0s6-3 9 0M3 15c3-3 6 3 9 0s6-3 9 0',
  },
  {
    slug: '5-4-3-2-1',
    title: $localize`:@@ex.grounding.title:5-4-3-2-1`,
    short: $localize`:@@ex.grounding.short:Kom terug in het moment met wat je ziet, voelt, hoort, ruikt en proeft.`,
    description: $localize`:@@ex.grounding.desc:De 5-4-3-2-1-oefening helpt je terug naar het hier en nu als je hoofd op hol slaat: zien, voelen, horen, ruiken en proeven.`,
    minutes: $localize`:@@ex.grounding.min:3 min`,
    category: 'rust',
    icon: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  },
  {
    slug: 'stemmingsdagboek',
    title: $localize`:@@ex.stemming.title:Stemmingsdagboek`,
    short: $localize`:@@ex.stemming.short:Geef je dag een cijfer en zie het verloop over weken.`,
    description: $localize`:@@ex.stemming.desc:Houd een stemmingsdagboek bij: geef elke dag een cijfer, voeg een notitie toe en zie je stemming over 14, 30 of 90 dagen in een grafiek.`,
    minutes: $localize`:@@ex.stemming.min:1 min`,
    category: 'bijhouden',
    icon: 'M3 17l5-5 4 3 8-8M3 21h18',
  },
  {
    slug: 'drie-goede-dingen',
    title: $localize`:@@ex.goed.title:Drie goede dingen`,
    short: $localize`:@@ex.goed.short:Schrijf elke avond drie dingen op die goed gingen.`,
    description: $localize`:@@ex.goed.desc:Schrijf elke avond drie dingen op die goed gingen, en waarom. Een eenvoudige oefening om bewust op te merken wat goed gaat.`,
    minutes: $localize`:@@ex.goed.min:3 min`,
    category: 'bijhouden',
    icon: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  },
];

export function exercise(slug: string): Exercise {
  const e = EXERCISES.find((x) => x.slug === slug);
  if (!e) throw new Error('Unknown exercise ' + slug);
  return e;
}
