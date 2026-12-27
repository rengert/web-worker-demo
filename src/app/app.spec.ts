import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { examples } from './app.routes';

describe('App', () => {
  it('renders a link for every example', async () => {
    await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('nav.examples a');
    expect([...links].map(a => a.textContent?.trim())).toEqual(examples.map(e => e.title.en));
  });

  it('offers a link to every language', async () => {
    await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('nav.lang-switch a');
    expect([...links].map(a => a.getAttribute('href'))).toEqual(['/en', '/de']);
  });

  it('shows the intro on phones only on the start page', async () => {
    const routes = [{ path: '**', children: [] }];
    await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter(routes)] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    const header = (fixture.nativeElement as HTMLElement).querySelector('header');
    await TestBed.inject(Router).navigateByUrl('/en/why');
    await fixture.whenStable();
    expect(header?.classList).not.toContain('compact');
    await TestBed.inject(Router).navigateByUrl('/en/parallel');
    await fixture.whenStable();
    expect(header?.classList).toContain('compact');
  });
});
