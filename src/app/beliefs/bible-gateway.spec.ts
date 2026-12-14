import { bibleGatewayUrl, localizeBibleReference } from './bible-gateway';

describe('bibleGatewayUrl', () => {
  it('keeps the Bulgarian query and BPB version', () => {
    expect(bibleGatewayUrl('Битие 1:2', 'bg')).toBe(
      'https://www.biblegateway.com/passage/?search=%D0%91%D0%B8%D1%82%D0%B8%D0%B5+1%3A2&version=BPB',
    );
  });

  it('translates the book name and uses NKJV for English', () => {
    expect(bibleGatewayUrl('2 Коринтяни 5:19, 20', 'en')).toBe(
      'https://www.biblegateway.com/passage/?search=2+Corinthians+5%3A19%2C+20&version=NKJV',
    );
    expect(bibleGatewayUrl('Псалми 119:105', 'en')).toBe(
      'https://www.biblegateway.com/passage/?search=Psalms+119%3A105&version=NKJV',
    );
    expect(bibleGatewayUrl('3 Йоан 2', 'en')).toBe(
      'https://www.biblegateway.com/passage/?search=3+John+2&version=NKJV',
    );
    expect(bibleGatewayUrl('2 Йоан 1', 'en')).toBe(
      'https://www.biblegateway.com/passage/?search=2+John+1&version=NKJV',
    );
  });

  it('falls back to the original query when the book is unknown', () => {
    expect(bibleGatewayUrl('Unknown 1:1', 'en')).toBe(
      'https://www.biblegateway.com/passage/?search=Unknown+1%3A1&version=NKJV',
    );
  });
});

describe('localizeBibleReference', () => {
  it('keeps the Bulgarian label unchanged', () => {
    expect(localizeBibleReference('Бит. 1:2', 'Битие 1:2', 'bg')).toBe('Бит. 1:2');
  });

  it('translates the book abbreviation for English', () => {
    expect(localizeBibleReference('Бит. 1:2', 'Битие 1:2', 'en')).toBe('Gen. 1:2');
    expect(localizeBibleReference('Д.А. 17:24-28', 'Деяния 17:24-28', 'en')).toBe('Acts 17:24-28');
    expect(localizeBibleReference('2 Пет. 1:20, 21', '2 Пет. 1:20-21', 'en')).toBe(
      '2 Pet. 1:20, 21',
    );
  });

  it('recovers the book from the query when the label omits it', () => {
    expect(localizeBibleReference('6:14-7:1', '2 Коринтяни 6:14-7:1', 'en')).toBe(
      '2 Cor. 6:14-7:1',
    );
  });

  it('falls back to the original label when no book can be parsed', () => {
    expect(localizeBibleReference('Unknown 1:1', 'Unknown 1:1', 'en')).toBe('Unknown 1:1');
  });
});
