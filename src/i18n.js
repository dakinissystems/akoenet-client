import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { LANDING_LOCALE_STORAGE_KEY } from './lib/landingLocale.js'
import { deepMergeTranslations } from './locales/mergeTranslations.js'
import { isCapacitorNative } from './lib/mobile-runtime.js'

const localeLoaders = {
  en: () => Promise.all([import('./locales/en.js'), import('./locales/enServerUi.js')]),
  es: () => Promise.all([import('./locales/es.js'), import('./locales/esServerUi.js')]),
}

/** i18next backend: each language ships in its own chunk and is fetched only when used. */
const lazyLocaleBackend = {
  type: 'backend',
  init() {},
  read(language, _namespace, callback) {
    const load = localeLoaders[language]
    if (!load) {
      callback(null, {})
      return
    }
    load()
      .then(([base, extra]) => callback(null, deepMergeTranslations(base.default, extra.default)))
      .catch((err) => callback(err, null))
  },
}

const mobileNative = isCapacitorNative()

export const i18nReady = i18n
  .use(lazyLocaleBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    // Mobile app: force English on startup.
    lng: mobileNative ? 'en' : undefined,
    fallbackLng: 'en',
    supportedLngs: ['en', 'es'],
    interpolation: { escapeValue: false },
    detection: {
      order: mobileNative ? [] : ['localStorage', 'navigator'],
      lookupLocalStorage: LANDING_LOCALE_STORAGE_KEY,
      caches: mobileNative ? [] : ['localStorage'],
    },
  })

export default i18n
