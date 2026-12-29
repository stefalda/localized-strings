/**
 * Return the current interface language
 * If the navigator object is defined it returns the current navigator language
 * otherwise it falls back to 'en-US'
 * Works in browsers
 */
export function getInterfaceLanguage(): string {
  const defaultLang = 'en-US';

  if (typeof navigator === 'undefined') {
    return defaultLang;
  }

  const nav: Navigator = navigator;

  if (nav) {
    if (nav.language) {
      return nav.language;
    }
    if (nav.languages && nav.languages[0]) {
      return nav.languages[0];
    }
    if ('userLanguage' in nav) {
      return (nav as any).userLanguage;
    }
    if ('browserLanguage' in nav) {
      return (nav as any).browserLanguage;
    }
  }

  return defaultLang;
}

/**
 * Interface for the props object containing language strings
 */
interface LocalizedStringsProps {
  [language: string]: {
    [key: string]: any;
  };
}

/**
 * Get the best match based on the language passed and the available languages
 * @param language - The target language code
 * @param props - Object containing available language translations
 */
export function getBestMatchingLanguage(language: string, props: LocalizedStringsProps): string {
  return getLanguageFallbacks(language, props)[0] ?? Object.keys(props)[0];
}

/**
 * Return the configured locale and its available parents, most specific first.
 * Keep the spelling of the matching dictionary key.
 */
export function getLanguageFallbacks(language: string, props: LocalizedStringsProps): string[] {
  const available = Object.keys(props);
  const matches: string[] = [];
  const parts = language.split('-');
  // Remove the entire extension suffix (e.g. -u-nu-hani) in one step.
  const extension = parts.findIndex((part, index) => index > 0 && part.length === 1);
  while (parts.length) {
    const candidate = parts.join('-');
    const match = Object.prototype.hasOwnProperty.call(props, candidate)
      ? candidate
      : available.find(code => code.toLowerCase() === candidate.toLowerCase());
    if (match !== undefined) matches.push(match);

    if (extension > 0 && parts.length > extension) parts.length = extension;
    else parts.pop();
  }

  return matches;
}

/**
 * Check that the keys used in the provided strings object don't collide with existing property
 * already defined in the LocalizedStrings object
 * @param translationKeys - Array of translation keys to validate
 */
export function validateTranslationKeys(translationKeys: string[]): void {
  const reservedNames: string[] = [
    '_interfaceLanguage',
    '_language',
    '_defaultLanguage',
    '_defaultLanguageFirstLevelKeys',
    '_translations',
    '_opts',
    '_availableLanguages',
    '__proto__',
    '_props'
  ];

  translationKeys.forEach((key) => {
    if (reservedNames.indexOf(key) !== -1) {
      throw new Error(`${key} cannot be used as a key. It is a reserved word.`);
    }
  });
}

/**
 * Get a random pseudo string back after specified a length
 * @param len - How many characters to get back
 */
export function randomPseudo(len: number): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

  for (let i = 0; i < len; i += 1) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }

  return text;
}
