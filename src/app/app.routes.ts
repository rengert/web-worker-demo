import { Routes } from '@angular/router';
import { isLang, Texts } from './i18n';

export interface Example {
  path: string;
  title: Texts;
  description: Texts;
  load: () => Promise<{ default: unknown }>;
}

export const examples: Example[] = [
  {
    path: 'why',
    title: { en: 'Why workers?', de: 'Warum Worker?' },
    description: {
      en: 'Why web workers keep an Angular UI smooth: the main thread, the 16.7 ms frame budget and when a worker pays off.',
      de: 'Warum Web Worker eine Angular-Oberfläche flüssig halten: der Main Thread, das 16,7-ms-Budget pro Frame und wann sich ein Worker lohnt.',
    },
    load: () => import('./examples/why'),
  },
  {
    path: 'heavy-work',
    title: { en: 'Heavy work', de: 'Schwere Arbeit' },
    description: {
      en: 'The same CPU-heavy job on the main thread and in a web worker, with a live fps meter.',
      de: 'Dieselbe rechenintensive Aufgabe im Main Thread und im Web Worker, mit Live-fps-Anzeige.',
    },
    load: () => import('./examples/heavy-work'),
  },
  {
    path: 'parallel',
    title: { en: 'Parallel workers', de: 'Parallele Worker' },
    description: {
      en: 'Four web workers in parallel vs. four jobs in one worker, shown as a timeline.',
      de: 'Vier Web Worker parallel gegen vier Aufgaben in einem Worker, als Zeitleiste dargestellt.',
    },
    load: () => import('./examples/parallel'),
  },
  {
    path: 'progress',
    title: { en: 'Progress events', de: 'Fortschritt' },
    description: {
      en: 'A web worker reports progress to the Angular app via an observable.',
      de: 'Ein Web Worker meldet seinen Fortschritt über ein Observable an die Angular-App.',
    },
    load: () => import('./examples/progress'),
  },
  {
    path: 'state',
    title: { en: 'Worker state', de: 'Zustand im Worker' },
    description: {
      en: 'Reading and writing a value that lives inside a web worker.',
      de: 'Einen Wert lesen und schreiben, der im Web Worker lebt.',
    },
    load: () => import('./examples/state'),
  },
  {
    path: 'errors',
    title: { en: 'Error handling', de: 'Fehlerbehandlung' },
    description: {
      en: 'An exception in a web worker rejects the promise in the Angular app.',
      de: 'Eine Exception im Web Worker lässt das Promise in der Angular-App fehlschlagen.',
    },
    load: () => import('./examples/errors'),
  },
  {
    path: 'fallback',
    title: { en: 'In-app fallback', de: 'Fallback ohne Worker' },
    description: {
      en: 'The same worker class running inside the app when web workers are not available.',
      de: 'Dieselbe Worker-Klasse läuft in der App, wenn keine Web Worker verfügbar sind.',
    },
    load: () => import('./examples/fallback'),
  },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'en/why' },
  {
    path: ':lang',
    canMatch: [(_route: unknown, segments: { path: string }[]) => isLang(segments[0]?.path)],
    children: [
      ...examples.map(example => ({
        path: example.path,
        data: { example },
        loadComponent: () => example.load().then(m => m.default as never),
      })),
      { path: '', pathMatch: 'full' as const, redirectTo: 'why' },
    ],
  },
  { path: '**', redirectTo: 'en/why' },
];
