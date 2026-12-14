import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  type Event as RouterEvent,
} from '@angular/router';
import { Subject } from 'rxjs';

import { RouteProgressComponent } from './route-progress.component';

describe('RouteProgressComponent', () => {
  let events$: Subject<RouterEvent>;
  let fixture: ComponentFixture<RouteProgressComponent>;
  let progressElement: HTMLElement;

  function emit(event: RouterEvent): void {
    events$.next(event);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    events$ = new Subject<RouterEvent>();

    TestBed.configureTestingModule({
      imports: [RouteProgressComponent],
      providers: [{ provide: Router, useValue: { events: events$.asObservable() } }],
    });

    fixture = TestBed.createComponent(RouteProgressComponent);
    fixture.detectChanges();
    progressElement = fixture.nativeElement.querySelector('.route-progress') as HTMLElement;
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  it('shows the bar only after the delay and finishes after navigation ends', () => {
    emit(new NavigationStart(1, '/blog'));
    expect(progressElement.classList).not.toContain('is-loading');

    vi.advanceTimersByTime(149);
    fixture.detectChanges();
    expect(progressElement.classList).not.toContain('is-loading');

    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(progressElement.classList).toContain('is-loading');

    emit(new NavigationEnd(1, '/blog', '/blog'));
    expect(progressElement.classList).toContain('is-finishing');
    expect(progressElement.classList).not.toContain('is-loading');

    vi.advanceTimersByTime(400);
    fixture.detectChanges();
    expect(progressElement.classList).not.toContain('is-finishing');
  });

  it('never shows the bar for a navigation faster than the delay', () => {
    emit(new NavigationStart(1, '/blog'));
    vi.advanceTimersByTime(100);
    emit(new NavigationEnd(1, '/blog', '/blog'));

    vi.advanceTimersByTime(200);
    fixture.detectChanges();

    expect(progressElement.classList).not.toContain('is-loading');
    expect(progressElement.classList).not.toContain('is-finishing');
  });

  it.each([
    new NavigationCancel(1, '/blog', ''),
    new NavigationError(1, '/blog', new Error('failed')),
    new NavigationEnd(1, '/blog', '/blog'),
  ])('finishes the bar on %s', (endEvent) => {
    emit(new NavigationStart(1, '/blog'));
    vi.advanceTimersByTime(150);
    fixture.detectChanges();

    emit(endEvent);
    expect(progressElement.classList).toContain('is-finishing');
  });
});
