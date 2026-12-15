import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Every route in app.routes.ts is prerendered to static HTML at build time.
 * Unknown paths fall back to the home page on Cloudflare Pages, and the
 * router then shows the "not found" page in the browser.
 */
export const serverRoutes: ServerRoute[] = [{ path: '**', renderMode: RenderMode.Prerender }];
