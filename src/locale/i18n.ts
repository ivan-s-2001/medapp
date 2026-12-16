import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import enCommon from './resources/en/common.json';
import enMedical from './resources/en/medical.json';
import ruCommon from './resources/ru/common.json';
import ruMedical from './resources/ru/medical.json';

const i18n = createInstance();

void i18n.use(initReactI18next).init({
    lng: getLocales()[0]?.languageCode === 'ru' ? 'ru' : 'en',
    fallbackLng: 'en',
    supportedLngs: ['en', 'ru'],
    resources: {
        en: { common: enCommon, medical: enMedical },
        ru: { common: ruCommon, medical: ruMedical },
    },
    ns: ['common', 'medical'],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    react: { useSuspense: true },
});

export default i18n;
