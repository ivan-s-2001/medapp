export const Locale = { EN: 'en', RU: 'ru' } as const;

export const localeNames = { en: 'English', ru: 'Русский' };

export const defaultLocale = Locale.EN;
export const supportedLanguages: string[] = [Locale.EN, Locale.RU];
