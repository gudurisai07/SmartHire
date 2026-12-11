import { useEffect, useRef, useState } from 'react';
import { getCountryCallingCode, isValidPhoneNumber, parsePhoneNumberFromString } from 'libphonenumber-js';
import { DEFAULT_PHONE_COUNTRY, PHONE_COUNTRIES, parsePhoneValue } from './phoneNumbers';

export default function PhoneField({ value = '', onChange }) {
  const initialValue = parsePhoneValue(value);
  const [country, setCountry] = useState(initialValue.country);
  const [number, setNumber] = useState(initialValue.nationalNumber);
  const lastEmittedValue = useRef(value);
  const countryDetails = PHONE_COUNTRIES.find((item) => item.code === country)
    || PHONE_COUNTRIES.find((item) => item.code === DEFAULT_PHONE_COUNTRY);
  const isValid = !number || isValidPhoneNumber(number, country);
  const hintId = 'phone-number-hint';

  useEffect(() => {
    if (value === lastEmittedValue.current) return;
    lastEmittedValue.current = value;
    const parsed = parsePhoneValue(value);
    setCountry(parsed.country);
    setNumber(parsed.nationalNumber);
  }, [value]);

  function updatePhone(nextCountry, nextNumber) {
    const digits = nextNumber.replace(/\D/g, '');
    setCountry(nextCountry);
    setNumber(digits);
    const nextValue = digits ? `+${getCountryCallingCode(nextCountry)}${digits}` : '';
    lastEmittedValue.current = nextValue;
    onChange(nextValue);
  }

  function handleNumberChange(event) {
    const input = event.target.value.trim();
    if (input.startsWith('+')) {
      const parsed = parsePhoneNumberFromString(input);
      if (parsed?.country) {
        updatePhone(parsed.country, parsed.nationalNumber);
        return;
      }
    }
    updatePhone(country, input);
  }

  return (
    <label className="phone-field">
      <span>Phone number</span>
      <div className="phone-input-row">
        <select
          aria-label="Country calling code"
          value={country}
          onChange={(event) => updatePhone(event.target.value, number)}
        >
          {PHONE_COUNTRIES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.callingCode} · {item.name}
            </option>
          ))}
        </select>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          aria-label="Phone number"
          aria-invalid={!isValid}
          aria-describedby={hintId}
          value={number}
          onChange={handleNumberChange}
          placeholder="Local number"
        />
      </div>
      <small
        className={`phone-validation-hint${number ? (isValid ? ' is-valid' : ' is-invalid') : ''}`}
        id={hintId}
        role="status"
      >
        {number
          ? isValid
            ? `Valid ${countryDetails?.name || 'international'} number`
            : `Enter a valid local number for ${countryDetails?.name || 'this country'}`
          : `Select a country code${countryDetails ? ` (${countryDetails.callingCode})` : ''}`}
      </small>
    </label>
  );
}
