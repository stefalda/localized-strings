import * as utils from "./utils";

// Define constant regex patterns
const placeholderReplaceRegex = /(\{[\d|\w]+\})/;
const placeholderReferenceRegex = /(\$ref\{[\w|.]+\})/;

function isTranslationGroup(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Define interfaces for props and options
export interface LocalizedStringsProps {
  [language: string]: {
    [key: string]: any;
  };
}

export interface LocalizedStringsOptions {
  customLanguageInterface?: () => string;
  pseudo?: boolean;
  pseudoMultipleLanguages?: boolean;
  logsEnabled?: boolean;
}

class LocalizedStringsImpl {
  private _opts: Required<LocalizedStringsOptions>;
  private _interfaceLanguage: string;
  private _language: string;
  private _defaultLanguage!: string;
  private _translations: Record<string, any> = {};
  private _props!: LocalizedStringsProps;
  private _availableLanguages!: string[];
  [key: string]: any;

  /**
   * Constructor used to provide the strings objects in various language and the optional callback to get
   * the interface language
   * @param props - the strings object
   * @param options - configuration options
   */
  constructor(props: LocalizedStringsProps, options?: LocalizedStringsOptions | (() => string)) {
    // Compatibility fix with previous version
    if (typeof options === "function") {
      options = { customLanguageInterface: options };
    }

    this._opts = {
      customLanguageInterface: utils.getInterfaceLanguage,
      pseudo: false,
      pseudoMultipleLanguages: false,
      logsEnabled: true,
      ...options
    };

    this._interfaceLanguage = this._opts.customLanguageInterface();
    this._language = this._interfaceLanguage;
    this.setContent(props);
  }

  /**
   * Set the strings objects based on the parameter passed in the constructor
   */
  setContent(props: LocalizedStringsProps): void {
    for (const translations of Object.values(props)) {
      utils.validateTranslationKeys(Object.keys(translations));
    }
    this._availableLanguages = Object.keys(props);
    this._defaultLanguage = this._availableLanguages[0];
    this._props = props;

    if (this._opts.pseudo) {
      this._pseudoAllValues(this._props);
    }
    this.setLanguage(this._interfaceLanguage);
  }

  /**
   * Replace all strings to pseudo value
   */
  private _pseudoAllValues(obj: { [key: string]: any }): void {
    Object.keys(obj).forEach(property => {
      if (typeof obj[property] === "object") {
        this._pseudoAllValues(obj[property]);
      } else if (typeof obj[property] === "string") {
        if (
          obj[property].indexOf("[") === 0 &&
          obj[property].lastIndexOf("]") === obj[property].length - 1
        ) {
          return;
        }

        const strArr = obj[property].split(" ");
        for (let i = 0; i < strArr.length; i += 1) {
          if (strArr[i].match(placeholderReplaceRegex) || strArr[i].match(placeholderReferenceRegex)) {
            // Keep special strings
            continue;
          }

          let len = strArr[i].length;
          if (this._opts.pseudoMultipleLanguages) {
            len = Math.floor(len * 1.4); // add length with 40%
          }
          strArr[i] = utils.randomPseudo(len);
        }
        obj[property] = `[${strArr.join(" ")}]`;
      }
    });
  }

  /**
   * Can be used from outside the class to force a particular language
   * independently from the interface one
   */
  setLanguage(language: string): void {
    const languages = utils.getLanguageFallbacks(language, this._props);
    this._language = languages[0] ?? this._defaultLanguage;

    for (const key of Object.keys(this._translations)) delete this[key];
    this._translations = {};
    for (const code of languages) {
      this._fallbackValues(this._props[code], this._translations);
    }
    if (!languages.includes(this._defaultLanguage)) {
      if (!languages.length && this._opts.logsEnabled) {
        console.log(`No localization found for language '${language}', using '${this._defaultLanguage}'`);
      }
      this._fallbackValues(this._props[this._defaultLanguage], this._translations, languages.length > 0);
    }
    Object.assign(this, this._translations);
  }

  /** Fill only missing keys, without writing inherited values into the input dictionaries. */
  private _fallbackValues(source: Record<string, any>, target: Record<string, any>, warn = false): void {
    for (const [key, value] of Object.entries(source)) {
      if (value === undefined) continue;
      if (!Object.prototype.hasOwnProperty.call(target, key)) {
        // Define an own key even when the name also exists on Object.prototype.
        Object.defineProperty(target, key, {
          value: isTranslationGroup(value) ? {} : value,
          enumerable: true, writable: true, configurable: true,
        });
        if (warn && this._opts.logsEnabled && !isTranslationGroup(value)) {
          console.log(
            `🚧 👷 key '${key}' not found in localizedStrings for language ${this._language} 🚧`
          );
        }
      }
      if (isTranslationGroup(value) && isTranslationGroup(target[key])) {
        this._fallbackValues(value, target[key], warn);
      }
    }
  }

  getLanguage(): string {
    return this._language;
  }

  getInterfaceLanguage(): string {
    return this._interfaceLanguage;
  }

  getAvailableLanguages(): string[] {
    return this._availableLanguages;
  }

  formatString(str: string, ...valuesForPlaceholders: any[]): string | any[] {
    let input = str || "";
    if (typeof input === "string") {
      input = this.getString(str, null, true) ?? input;
    }

    const ref = input
      .split(placeholderReferenceRegex)
      .filter(Boolean)
      .map(textPart => {
        if (textPart.match(placeholderReferenceRegex)) {
          const matchedKey = textPart.slice(5, -1);
          const referenceValue = this.getString(matchedKey);
          if (referenceValue !== null) return referenceValue;
          if (this._opts.logsEnabled) {
            console.log(
              `No Localization ref found for '${textPart}' in string '${str}'`
            );
          }
          return `$ref(id:${matchedKey})`;
        }
        return textPart;
      })
      .join("");

    return ref
      .split(placeholderReplaceRegex)
      .filter(Boolean)
      .map(textPart => {
        if (textPart.match(placeholderReplaceRegex)) {
          const matchedKey = textPart.slice(1, -1);
          let valueForPlaceholder = valuesForPlaceholders[matchedKey as any];

          if (valueForPlaceholder === undefined && valuesForPlaceholders[0]) {
            valueForPlaceholder = valuesForPlaceholders[0][matchedKey];
          }

          return valueForPlaceholder;
        }
        return textPart;
      })
      .join("");
  }

  getString(key: string, language?: string | null, omitWarning = false): string | null {
    if (typeof key !== "string") return null;
    const paths = key.split(".");
    const lookup = (translations: Record<string, any>): string | undefined => {
      let current: any = translations;
      for (const path of paths) {
        if (current == null || !Object.prototype.hasOwnProperty.call(current, path)) return;
        current = current[path];
      }
      return current;
    };

    const warn = !omitWarning && this._opts.logsEnabled;
    if (language) {
      for (const code of utils.getLanguageFallbacks(language, this._props)) {
        const value = lookup(this._props[code]);
        if (value !== undefined) return value;
      }
      const value = lookup(this._props[this._defaultLanguage]);
      if (value !== undefined) {
        if (warn) console.log(`Key '${key}' not found for '${language}', using '${this._defaultLanguage}'`);
        return value;
      }
    } else {
      const value = lookup(this._translations);
      if (value !== undefined) return value;
    }

    if (warn) console.log(`No localization found for key '${key}' and language '${language || this._language}'`);
    return null;
  }

  getContent(): LocalizedStringsProps {
    return this._props;
  }
}

// ---- Public typings -------------------------------------------------------
// `LocalizedStringsMethods` describes the instance methods, while
// `LocalizedStrings<T>` intersects them with the shape of a single language's
// strings. This allows `new LocalizedStrings<MyStrings>({ en })` to expose the
// `MyStrings` keys in a type-safe way.

export interface LocalizedStringsMethods {
  setContent(props: LocalizedStringsProps): void;
  setLanguage(language: string): void;
  getLanguage(): string;
  getInterfaceLanguage(): string;
  getAvailableLanguages(): string[];
  formatString(str: string, ...valuesForPlaceholders: any[]): string | any[];
  getString(key: string, language?: string | null, omitWarning?: boolean): string | null;
  getContent(): LocalizedStringsProps;
}

export type LocalizedStrings<T = Record<string, any>> = LocalizedStringsMethods & T;

interface LocalizedStringsFactory {
  new <T extends Record<string, any>>(
    props: { [language: string]: T },
    options?: LocalizedStringsOptions | (() => string)
  ): LocalizedStrings<T>;
}

const LocalizedStrings = LocalizedStringsImpl as unknown as LocalizedStringsFactory;

export default LocalizedStrings;
