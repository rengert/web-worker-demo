import { RenderMode, ServerRoute } from '@angular/ssr';
import { examples } from './app.routes';
import { langs } from './i18n';

const getPrerenderParams = async () => langs.map(lang => ({ lang }));

// Every page is prerendered to static HTML per language, so crawlers get real content (GitHub Pages has no server).
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: ':lang', renderMode: RenderMode.Prerender, getPrerenderParams },
  ...examples.map(e => ({ path: `:lang/${e.path}`, renderMode: RenderMode.Prerender as const, getPrerenderParams })),
  { path: '**', renderMode: RenderMode.Client },
];
