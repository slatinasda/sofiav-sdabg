import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BibleGatewayUrlPipe } from './bible-gateway-url.pipe';
import { BibleRefLabelPipe } from './bible-ref-label.pipe';

describe('Bible reference pipes', () => {
  function createPipes(locale: string) {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: locale }],
    });

    return {
      url: TestBed.runInInjectionContext(() => new BibleGatewayUrlPipe()),
      label: TestBed.runInInjectionContext(() => new BibleRefLabelPipe()),
    };
  }

  it('builds English NKJV links and labels', () => {
    const { url, label } = createPipes('en');

    expect(url.transform('Битие 1:2')).toBe(
      'https://www.biblegateway.com/passage/?search=Genesis+1%3A2&version=NKJV',
    );
    expect(label.transform('Бит. 1:2', 'Битие 1:2')).toBe('Gen. 1:2');
  });

  it('keeps Bulgarian BPB links and labels unchanged', () => {
    const { url, label } = createPipes('bg');

    expect(url.transform('Битие 1:2')).toBe(
      'https://www.biblegateway.com/passage/?search=%D0%91%D0%B8%D1%82%D0%B8%D0%B5+1%3A2&version=BPB',
    );
    expect(label.transform('Бит. 1:2', 'Битие 1:2')).toBe('Бит. 1:2');
  });
});
