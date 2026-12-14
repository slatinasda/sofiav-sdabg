export interface BibleBookName {
  readonly enFull: string;
  readonly enShort: string;
}

export interface BibleReference {
  readonly book: BibleBookName;
  readonly passage: string;
}

interface BibleBookDefinition extends BibleBookName {
  readonly aliases: readonly string[];
}

interface BookAlias {
  readonly alias: string;
  readonly book: BibleBookName;
}

const BIBLE_BOOK_DEFINITIONS: readonly BibleBookDefinition[] = [
  { aliases: ['Битие', 'Бит.'], enFull: 'Genesis', enShort: 'Gen.' },
  { aliases: ['Изход', 'Изх.'], enFull: 'Exodus', enShort: 'Exod.' },
  { aliases: ['Левит', 'Лев.'], enFull: 'Leviticus', enShort: 'Lev.' },
  { aliases: ['Числа', 'Чис.'], enFull: 'Numbers', enShort: 'Num.' },
  { aliases: ['Второзаконие', 'Вт.'], enFull: 'Deuteronomy', enShort: 'Deut.' },
  { aliases: ['1 Летописи', '1 Лет.'], enFull: '1 Chronicles', enShort: '1 Chron.' },
  { aliases: ['Псалми', 'Пс.'], enFull: 'Psalms', enShort: 'Ps.' },
  { aliases: ['Притчи', 'Пр.'], enFull: 'Proverbs', enShort: 'Prov.' },
  { aliases: ['Еклесиаст', 'Екл.'], enFull: 'Ecclesiastes', enShort: 'Eccl.' },
  { aliases: ['Исая', 'Ис.'], enFull: 'Isaiah', enShort: 'Isa.' },
  { aliases: ['Йеремия', 'Йер.'], enFull: 'Jeremiah', enShort: 'Jer.' },
  { aliases: ['Йезекиил', 'Йез.'], enFull: 'Ezekiel', enShort: 'Ezek.' },
  { aliases: ['Даниил', 'Дан.'], enFull: 'Daniel', enShort: 'Dan.' },
  { aliases: ['Йоил'], enFull: 'Joel', enShort: 'Joel' },
  { aliases: ['Агей', 'Аг.'], enFull: 'Haggai', enShort: 'Hag.' },
  { aliases: ['Малахия', 'Мал.'], enFull: 'Malachi', enShort: 'Mal.' },
  { aliases: ['Матей', 'Мат.'], enFull: 'Matthew', enShort: 'Matt.' },
  { aliases: ['Марк'], enFull: 'Mark', enShort: 'Mark' },
  { aliases: ['Лука'], enFull: 'Luke', enShort: 'Luke' },
  { aliases: ['Йоан'], enFull: 'John', enShort: 'John' },
  { aliases: ['Деяния', 'Д.А.'], enFull: 'Acts', enShort: 'Acts' },
  { aliases: ['Римляни', 'Рим.'], enFull: 'Romans', enShort: 'Rom.' },
  { aliases: ['1 Коринтяни', '1 Кор.'], enFull: '1 Corinthians', enShort: '1 Cor.' },
  { aliases: ['2 Коринтяни', '2 Кор.'], enFull: '2 Corinthians', enShort: '2 Cor.' },
  { aliases: ['Галатяни', 'Гал.'], enFull: 'Galatians', enShort: 'Gal.' },
  { aliases: ['Ефесяни', 'Еф.'], enFull: 'Ephesians', enShort: 'Eph.' },
  { aliases: ['Филипяни', 'Фил.'], enFull: 'Philippians', enShort: 'Phil.' },
  { aliases: ['Колосяни', 'Кол.'], enFull: 'Colossians', enShort: 'Col.' },
  { aliases: ['1 Солунци', '1 Сол.'], enFull: '1 Thessalonians', enShort: '1 Thess.' },
  { aliases: ['2 Солунци', '2 Сол.'], enFull: '2 Thessalonians', enShort: '2 Thess.' },
  { aliases: ['1 Тимотей', '1 Тим.'], enFull: '1 Timothy', enShort: '1 Tim.' },
  { aliases: ['2 Тимотей', '2 Тим.'], enFull: '2 Timothy', enShort: '2 Tim.' },
  { aliases: ['Тит'], enFull: 'Titus', enShort: 'Titus' },
  { aliases: ['Евреи', 'Евр.'], enFull: 'Hebrews', enShort: 'Heb.' },
  { aliases: ['1 Петър', '1 Пет.'], enFull: '1 Peter', enShort: '1 Pet.' },
  { aliases: ['2 Петър', '2 Пет.'], enFull: '2 Peter', enShort: '2 Pet.' },
  { aliases: ['1 Йоан'], enFull: '1 John', enShort: '1 John' },
  { aliases: ['2 Йоан'], enFull: '2 John', enShort: '2 John' },
  { aliases: ['3 Йоан'], enFull: '3 John', enShort: '3 John' },
  { aliases: ['Юда'], enFull: 'Jude', enShort: 'Jude' },
  { aliases: ['Откровение', 'Откр.'], enFull: 'Revelation', enShort: 'Rev.' },
];

const BOOK_ALIASES: readonly BookAlias[] = BIBLE_BOOK_DEFINITIONS.flatMap(
  ({ aliases, enFull, enShort }) => {
    const book: BibleBookName = { enFull, enShort };
    return aliases.map((alias) => ({ alias, book }));
  },
).sort((a, b) => b.alias.length - a.alias.length);

/** Splits a Bulgarian Bible reference into its English book name and the passage suffix. */
export function parseBibleReference(value: string): BibleReference | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const match = BOOK_ALIASES.find(({ alias }) => trimmed.startsWith(`${alias} `));
  if (!match) {
    return null;
  }

  return {
    book: match.book,
    passage: trimmed.slice(match.alias.length + 1),
  };
}
