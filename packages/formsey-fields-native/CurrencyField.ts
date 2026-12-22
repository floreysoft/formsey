import { customField, getLanguage, getLibrary, Option } from '@formsey/core';
import { SelectField } from './SelectField';

const CURRENCIES = ["AED", "AFN", "ALL", "AMD", "ANG", "AOA", "ARS", "AUD", "AWG", "AZN", "BAM", "BBD", "BDT", "BGN", "BHD", "BIF", "BMD", "BND", "BOB", "BRL", "BSD", "BTN", "BWP", "BYN", "BZD", "CAD", "CDF", "CHF", "CLP", "CNY", "COP", "CRC", "CUC", "CUP", "CVE", "CZK", "DJF", "DKK", "DOP", "DZD", "EGP", "ERN", "ETB", "EUR", "FJD", "FKP", "GBP", "GEL", "GHS", "GIP", "GMD", "GNF", "GTQ", "GYD", "HKD", "HNL", "HRK", "HTG", "HUF", "IDR", "ILS", "INR", "IQD", "IRR", "ISK", "JMD", "JOD", "JPY", "KES", "KGS", "KHR", "KMF", "KPW", "KRW", "KWD", "KYD", "KZT", "LAK", "LBP", "LKR", "LRD", "LSL", "LYD", "MAD", "MDL", "MGA", "MKD", "MMK", "MNT", "MOP", "MRU", "MUR", "MVR", "MWK", "MXN", "MYR", "MZN", "NAD", "NGN", "NIO", "NOK", "NPR", "NZD", "OMR", "PAB", "PEN", "PGK", "PHP", "PKR", "PLN", "PYG", "QAR", "RON", "RSD", "RUB", "RWF", "SAR", "SBD", "SCR", "SDG", "SEK", "SGD", "SHP", "SLL", "SOS", "SRD", "SSP", "STN", "SVC", "SYP", "SZL", "THB", "TJS", "TMT", "TND", "TOP", "TRY", "TTD", "TWD", "TZS", "UAH", "UGX", "USD", "UYU", "UZS", "VES", "VND", "VUV", "WST", "XAF", "XCD", "XDR", "XOF", "XPF", "XSU", "YER", "ZAR", "ZMW", "ZWL"]

/** Options per language, created when they are first needed. */
const cache = new Map<string, Option[]>()

function createOptions(language: string): Option[] {
  const names = new Intl.DisplayNames([language, "en"], { type: "currency" })
  return CURRENCIES.map(value => ({ label: names.of(value) || value, value })).sort((a, b) => a.label.localeCompare(b.label, language))
}

/** `<formsey-currency>`, field type `currency`: Selects a currency. The value is the ISO 4217 code. */
@customField("formsey-currency")
export class CurrencyField extends SelectField {
  protected searchThreshold = 10

  protected get options(): Option[] {
    const language = getLanguage()
    if (!cache.has(language)) {
      cache.set(language, createOptions(language))
    }
    return cache.get(language)!
  }
}

getLibrary("native").registerField("currency", "formsey-currency", "@formsey/fields-native/CurrencyField")
