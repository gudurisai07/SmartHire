import { getCountries, getCountryCallingCode, isValidPhoneNumber, parsePhoneNumberFromString } from 'libphonenumber-js';

export const DEFAULT_PHONE_COUNTRY = 'IN';

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

export const PHONE_COUNTRIES = getCountries()
  .map((code) => ({
    code,
    name: regionNames.of(code) || code,
    callingCode: `+${getCountryCallingCode(code)}`,
  }))
  .sort((left, right) => left.name.localeCompare(right.name));

export function parsePhoneValue(value) {
  const rawValue = typeof value === 'string' ? value.trim() : '';
  const parsed = rawValue ? parsePhoneNumberFromString(rawValue, DEFAULT_PHONE_COUNTRY) : null;
  if (parsed) {
    const country = parsed.country
      || (parsed.countryCallingCode === '1' ? 'US' : DEFAULT_PHONE_COUNTRY);
    return { country, nationalNumber: parsed.nationalNumber };
  }
  return {
    country: DEFAULT_PHONE_COUNTRY,
    nationalNumber: rawValue.replace(/\D/g, ''),
  };
}

export function isPhoneNumberValid(value) {
  const rawValue = typeof value === 'string' ? value.trim() : '';
  if (!rawValue) return true;
  const parsed = parsePhoneNumberFromString(rawValue, DEFAULT_PHONE_COUNTRY);
  return Boolean(parsed?.isValid());
}

export function normalizePhoneNumber(value) {
  const rawValue = typeof value === 'string' ? value.trim() : '';
  if (!rawValue) return '';
  const parsed = parsePhoneNumberFromString(rawValue, DEFAULT_PHONE_COUNTRY);
  return parsed?.isValid() ? parsed.number : rawValue;
}
