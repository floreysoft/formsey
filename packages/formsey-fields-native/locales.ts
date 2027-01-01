import { getLanguage, type Option } from '@formsey/core';

const LOCALES = ["af", "ar-dz", "ar-kw", "ar-ly", "ar-ma", "ar-sa", "ar-tn", "ar", "az", "be", "bg", "bn-bd", "bn", "br", "bs", "ca", "cs", "cy", "da", "de-at", "de-ch", "de", "el", "en", "en-us", "en-au", "en-ca", "en-gb", "en-ie", "en-il", "en-in", "en-nz", "en-sg", "eo", "es-do", "es-mx", "es-us", "es", "et", "eu", "fa", "fi", "fil", "fo", "fr-ca", "fr-ch", "fr", "fy", "gd", "gl", "gu", "he", "hi", "hr", "hu", "hy-am", "id", "is", "it-ch", "it", "ja", "jv", "ka", "kk", "km", "kn", "ko", "ku", "ky", "lb", "lo", "lt", "lv", "mi", "mk", "ml", "mn", "mr", "ms-my", "ms", "mt", "my", "nb", "ne", "nl-be", "nl", "nn", "pa-in", "pl", "pt-br", "pt", "ro", "ru", "sd", "si", "sk", "sl", "sq", "sr-cyrl", "sr", "sv", "sw", "ta", "te", "tg", "th", "tk", "tl-ph", "tr", "ug-cn", "uk", "ur", "uz-latn", "uz", "vi", "yo", "zh-cn", "zh-hk", "zh-mo", "zh-tw"]

/** Options per language, created when they are first needed. */
const cache = new Map<string, Option[]>()

function createOptions(language: string): Option[] {
  const names = new Intl.DisplayNames([language, "en"], { type: "language" })
  return LOCALES.map(value => ({ label: names.of(value) || value, value })).sort((a, b) => a.label.localeCompare(b.label, language))
}

/** The options of `locale` in the current language. */
export function localeOptions(): Option[] {
  const language = getLanguage()
  if (!cache.has(language)) {
    cache.set(language, createOptions(language))
  }
  return cache.get(language)!
}
