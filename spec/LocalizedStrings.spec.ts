import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LocalizedStrings from '../lib/LocalizedStrings.es';

describe('Main Library Functions', () => {
  let strings: any;

  beforeEach(() => {
    vi.stubGlobal('navigator', {}); // Mocking the navigator object

    strings = new LocalizedStrings(
      {
        en: {
          language: 'english',
          how: 'How do you want your egg today?',
          boiledEgg: 'Boiled egg',
          softBoiledEgg: 'Soft-boiled egg',
          choice: 'How to choose the egg',
          formattedValue: "I'd like some {0} and {1}, or just {0}",
          ratings: {
            excellent: 'excellent',
            good: 'good',
            missingComplex: 'missing value',
          },
          missing: 'missing value',
          currentDate: 'The current date is {month} {day}, {year}!',
          falsy: '{0} {1} {2} {3} {4} {5}',
          empty: '',
          reference: '$ref{ratings.excellent}',
          referenceAdvanced: '$ref{falsy}',
        },
        it: {
          language: 'italian',
          how: 'Come vuoi il tuo uovo oggi?',
          boiledEgg: 'Uovo sodo',
          softBoiledEgg: 'Uovo alla coque',
          choice: "Come scegliere l'uovo",
          ratings: {
            excellent: 'eccellente',
            good: 'buono',
          },
          formattedValue: "Vorrei un po' di {0} e {1}, o solo {0}",
          currentDate: 'La data corrente è {month} {day}, {year}!',
          falsy: '{0} {1} {2} {3} {4} {5}',
          empty: '',
        },
      },
      { logsEnabled: false },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('Set default language to en', () => {
    expect(strings.getLanguage()).toEqual('en');
  });

  it('List available languages', () => {
    expect(strings.getAvailableLanguages()).toEqual(['en', 'it']);
  });

  it('Extract simple value from default language', () => {
    expect(strings.how).toEqual('How do you want your egg today?');
  });

  it('Extract complex value from default language', () => {
    expect(strings.ratings.good).toEqual('good');
  });

  it('Get complex missing key from default language', () => {
    expect(strings.ratings.missingComplex).toEqual('missing value');
  });

  it('Get missing key from default language', () => {
    expect(strings.ratings.notfound).toBeUndefined();
  });

  it('Format string in default language', () => {
    expect(
      strings.formatString(strings.formattedValue, 'cake', 'ice-cream'),
    ).toEqual("I'd like some cake and ice-cream, or just cake");
  });

  it('Switch language to Italian', () => {
    strings.setLanguage('it');
    expect(strings.getLanguage()).toEqual('it');
  });

  it('Extract simple value from Italian', () => {
    strings.setLanguage('it');
    expect(strings.how).toEqual('Come vuoi il tuo uovo oggi?');
  });

  it('Extract complex value from Italian', () => {
    strings.setLanguage('it');
    expect(strings.ratings.good).toEqual('buono');
  });

  it('Get missing key from Italian', () => {
    strings.setLanguage('it');
    expect(strings.missing).toEqual('missing value');
  });

  it('Get complex missing key from Italian', () => {
    strings.setLanguage('it');
    expect(strings.ratings.missingComplex).toEqual('missing value');
  });

  it('Format string in Italian', () => {
    strings.setLanguage('it');
    expect(
      strings.formatString(strings.formattedValue, 'torta', 'gelato'),
    ).toEqual("Vorrei un po' di torta e gelato, o solo torta");
  });

  it('Get string in a different language', () => {
    strings.setLanguage('it');
    expect(strings.getString('choice', 'en')).toBe('How to choose the egg');
    expect(strings.getString('ratings.good', 'en')).toBe('good');
    expect(strings.getLanguage()).toBe('it');
    expect(strings.ratings.good).toBe('buono');
  });

  it('Switch to different props', () => {
    strings.setContent({
      fr: { hello: 'bonjour' },
      en: { hello: 'hello' },
      it: { hello: 'ciao' },
    });
    strings.setLanguage('fr');
    expect(strings.hello).toEqual('bonjour');
  });

  it('Switch to different props with nested objects', () => {
    strings = new LocalizedStrings({
      en: { a: { b: { x: 'foo', y: 'bar' }, c: { z: 'baz' } } },
    }, {});
    strings.setContent({
      en: { a: { b: { x: 'a.b.x', y: 'a.b.y' }, c: { z: 'a.c.z' } } },
    });
    strings.setLanguage('en');
    expect(strings.a.b.x).toEqual('a.b.x');
  });

  it('Replace a single language using setContent', () => {
    strings = new LocalizedStrings({
      en: { how: 'How do you want your egg today?', boiledEgg: 'Boiled egg' },
      it: { how: 'Come vuoi il tuo uovo oggi?', boiledEgg: 'Uovo bollito' },
    }, {});

    strings.setContent({
      ...strings.getContent(),
      en: { how: 'How do you want your egg today, mate?', boiledEgg: 'Egg' },
    });

    expect(strings.how).toEqual('How do you want your egg today, mate?');
    strings.setLanguage('it');
    expect(strings.how).toEqual('Come vuoi il tuo uovo oggi?');
  });

  it('Handles named tokens in format strings', () => {
    const formatTokens = { month: 'January', day: '12', year: '2018' };
    expect(strings.formatString(strings.currentDate, formatTokens)).toEqual(
      'The current date is January 12, 2018!',
    );
  });

  it('Handles falsy values', () => {
    expect(
      strings.formatString(strings.falsy, 0, false, '', null, undefined, NaN),
    ).toEqual([0, false, '', null, undefined, NaN].join(' '));
  });

  it('Handles empty strings', () => {
    expect(strings.empty).toEqual('');
  });

  it('Handle reference values', () => {
    expect(strings.formatString(strings.reference)).toEqual('excellent');
  });

  it('Handle reference values with falsy replacements', () => {
    expect(
      strings.formatString(
        strings.referenceAdvanced,
        0,
        false,
        '',
        null,
        undefined,
        NaN,
      ),
    ).toEqual([0, false, '', null, undefined, NaN].join(' '));
  });

  //formattedValue: "I'd like some {0} and {1}, or just {0}",
  it('shouldn\'t crash when parameters are null or undefined', () => {
    expect(strings.formatString(strings.formattedValue, null, undefined))
      .toEqual("I'd like some  and , or just ");
  });


});

describe('Locale fallback', () => {
  const locale = 'zh-Hans-CN-bauddha-u-nu-hani';

  function makeStrings(language = locale) {
    return new LocalizedStrings({
      en: { menu: { title: 'Menu', action: 'Open', help: 'Help' }, empty: 'default' },
      zh: { menu: { title: '菜单', action: '打开' }, label: '$ref{menu.title} {0}' },
      'zh-Hans': { menu: { action: '开启' }, onlyInScript: '简体' },
      'zh-Hans-CN': { region: '中国' },
      'zh-Hans-CN-bauddha': { variant: 'bauddha' },
      [locale]: { menu: { title: '选单' }, empty: '' },
    }, { customLanguageInterface: () => language, logsEnabled: false });
  }

  it('fills missing keys from each parent locale before using the default', () => {
    const strings = makeStrings();
    expect(strings.getLanguage()).toBe(locale);
    expect(strings.variant).toBe('bauddha');
    expect(strings.region).toBe('中国');
    expect(strings.menu).toEqual({ title: '选单', action: '开启', help: 'Help' });
    expect(strings.getString('menu.action')).toBe('开启');
    expect(strings.getString('menu.help')).toBe('Help');
    expect(strings.getString('menu.missing')).toBeNull();
    expect(strings.formatString('label', '1')).toBe('选单 1');
    expect(strings.empty).toBe('');
    expect(strings.formatString('empty')).toBe('');
    expect(strings.formatString('A$ref{empty}B')).toBe('AB');
  });

  it('skips absent locales and resolves explicit lookups without switching language', () => {
    const strings = makeStrings('zh-hans-SG');
    expect(strings.getLanguage()).toBe('zh-Hans');
    expect(strings.getString('menu.title', 'zh-TW')).toBe('菜单');
    expect(strings.getString('menu.action', locale)).toBe('开启');
    expect(strings.getString('region', 'zh-Hans-CN-u-nu-hani')).toBe('中国');
    expect(strings.getString('menu.help', 'de-AT')).toBe('Help');
    expect(strings.getLanguage()).toBe('zh-Hans');
    expect(strings.menu.title).toBe('菜单');
  });

  it('keeps source dictionaries and previous languages separate', () => {
    const strings = makeStrings();
    expect(strings.getContent()[locale].menu).toEqual({ title: '选单' });
    strings.setLanguage('zh-TW');
    expect(strings.menu.action).toBe('打开');
    expect(strings.onlyInScript).toBeUndefined();
    strings.setLanguage('fr');
    expect(strings.getLanguage()).toBe('en');
    expect(strings.menu.title).toBe('Menu');
    expect(strings.label).toBeUndefined();
    expect(strings.getAvailableLanguages()).toContain('zh');
    strings.setContent({ it: { message: 'Ciao' } });
    expect(strings.menu).toBeUndefined();
    expect(strings.getString('message')).toBe('Ciao');
    expect(strings.getAvailableLanguages()).toEqual(['it']);
  });

  it('logs only after exhausting the locale chain and honors warning options', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const strings = new LocalizedStrings({
        en: { greeting: 'Hello', help: 'Help' },
        it: { greeting: 'Ciao' },
        'it-IT': {},
      }, () => 'it-IT');
      expect(log).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalledWith(expect.stringContaining('help'));
      log.mockClear();
      expect(strings.getString('greeting', 'it-CH')).toBe('Ciao');
      expect(strings.getString('help', 'it-CH', true)).toBe('Help');
      expect(makeStrings('de').getString('unknown')).toBeNull();
      expect(log).not.toHaveBeenCalled();
      expect(strings.getString('help', 'it-CH')).toBe('Help');
      expect(log).toHaveBeenCalledTimes(1);
    } finally {
      log.mockRestore();
    }
  });
});
