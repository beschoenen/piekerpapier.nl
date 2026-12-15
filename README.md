# Piekerpapier

Piekerpapier is a free website with self-help exercises against worrying. The exercises come from cognitive behavioural therapy (CBT). The user interface is in Dutch.

Live site: https://piekerpapier.nl

## Privacy

The site has no back end. All data stays in the browser of the user (localStorage). The site uses no cookies, no analytics and no third-party resources. The fonts are self-hosted. The Content Security Policy in `public/_headers` blocks all network requests from the page (`connect-src 'none'`) and enforces Trusted Types.

Before launch:

1. Set `SITE_OWNER`, `CONTACT_EMAIL` and `REPO_URL` in `src/app/core/i18n.ts`.
2. In the Cloudflare dashboard, turn off Web Analytics, Bot Fight Mode, JavaScript detections, Rocket Loader and Email Obfuscation. These features add scripts or cookies.
3. Run `curl -sI https://piekerpapier.nl/` and make sure that the response has no `set-cookie` header.

## Exercises

| Route | Exercise |
| --- | --- |
| `/piekerkwartier` | Worry time with a parking list and a timer |
| `/piekerboom` | Worry tree: make a plan or let go |
| `/g-schema` | 5G schema: event, thoughts, feelings, behaviour, consequences |
| `/gedachten-uitdagen` | Thought challenging with evidence for and against |
| `/denkfouten` | Recognise cognitive distortions |
| `/taartpunt` | Responsibility pie chart |
| `/gedragsexperiment` | Behavioural experiment |
| `/ademhaling` | Paced breathing |
| `/5-4-3-2-1` | 5-4-3-2-1 grounding |
| `/stemmingsdagboek` | Mood diary with a chart |
| `/drie-goede-dingen` | Three good things |
| `/mijn-gegevens` | Export, import and delete all local data |
| `/over` | About, privacy and help lines |

## Requirements

- Node.js `^22.22.3`, `^24.15.0` or `>=26` (see `.nvmrc`)
- npm

## Develop

1. Install the dependencies: `npm ci`
2. Start the development server: `npm start`
3. Open http://localhost:4200 in a browser.

- Start the English version: `npm run start:en`

## Build

1. Run `npm run build`.
2. Find the output in `dist/piekerpapier/browser`.

The build prerenders every page in every language to static HTML. Then `scripts/postbuild.mjs` does these steps:

- It moves `route/index.html` to `route.html`, so Cloudflare Pages serves `/route` without a redirect.
- It writes `404.html` for each language.
- It writes `sitemap.xml` with hreflang links.

## Languages

Dutch is the source language and is served at `/`. English is served at `/en/`. Each language is a separate build with its own URLs, canonical links and hreflang links.

To change a text:

1. Change the Dutch text in the template or the `$localize` string. Keep the `@@id`.
2. Run `npm run i18n:extract`. The script lists missing and unused translations.
3. Update `src/locale/messages.en.json`.

To add a language, for example German:

1. Add `de` to `i18n.locales` in `angular.json`, with `"subPath": "de"`.
2. Copy `src/locale/messages.en.json` to `src/locale/messages.de.json` and translate it.
3. Add the language to `LOCALES` in `src/app/core/i18n.ts` and in `scripts/postbuild.mjs`.
4. Add a `/de/media/*` cache rule to `public/_headers`.

## Search engines

- Every page has a unique title, description, canonical URL, hreflang links and Open Graph tags (`src/app/core/seo.ts`).
- The home page and the exercise pages have JSON-LD structured data in the static HTML.
- `robots.txt` points to `sitemap.xml`.
- After launch, add the site to Google Search Console and Bing Webmaster Tools, and submit the sitemap.

## Deploy to Cloudflare Pages

1. Connect the repository to a Cloudflare Pages project.
2. Set the build command to `npm run build`.
3. Set the build output directory to `dist/piekerpapier/browser`.

Cloudflare Pages reads the Node.js version from `.nvmrc`. Unknown URLs get the `404.html` of the nearest language folder with status 404.

The file `public/_headers` sets the security headers, including a strict Content Security Policy. Do not add scripts, styles or fonts from other domains. If you must add them, update the policy too.

## Project structure

- `src/app/core`: storage, exercise metadata, SEO, language settings and the shared form logic
- `src/locale`: extracted Dutch messages and the English translation
- `scripts`: post-build steps and the translation check
- `src/app/shared`: shared components (page header, scale, saved list, list input, icon)
- `src/app/pages`: one file for each page
- `src/styles.css`: the house style (colours, fonts and base components)

## Add an exercise

1. Add the metadata to `EXERCISES` in `src/app/core/exercises.ts`. Mark all texts with `$localize` and an `@@id`.
2. Add a page component in `src/app/pages`. For a form with saved entries, extend `FormExercise`.
3. Add the route to `src/app/app.routes.ts`.
4. If the exercise stores a list, add the storage key to `LIST_KEYS` in `src/app/pages/mijn-gegevens.ts`.

## Preview build

`npm run build:preview` makes a client-only build with hash routing and a relative base URL. Use it only on hosts that cannot serve deep links. It has no prerendering.

## Disclaimer

Piekerpapier is not a treatment and does not replace professional help. A qualified professional must review the exercise texts before you publish changes to them.

## License

MIT. See `LICENSE`.
