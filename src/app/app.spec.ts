import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
});
