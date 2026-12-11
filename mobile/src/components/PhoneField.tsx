import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
} from 'libphonenumber-js';
import type { CountryCode } from 'libphonenumber-js';
import { colors } from '@/constants/theme';

const DEFAULT_COUNTRY: CountryCode = 'IN';
const regionNames = typeof Intl.DisplayNames === 'undefined'
  ? null
  : new Intl.DisplayNames(['en'], { type: 'region' });
const countries = getCountries()
  .map((code) => ({
    code,
    name: regionNames?.of(code) || code,
    callingCode: `+${getCountryCallingCode(code)}`,
  }))
  .sort((left, right) => left.name.localeCompare(right.name));

function parseValue(value: string): { country: CountryCode; number: string } {
  const parsed = value ? parsePhoneNumberFromString(value, DEFAULT_COUNTRY) : null;
  if (parsed) {
    return {
      country: parsed.country || (parsed.countryCallingCode === '1' ? 'US' : DEFAULT_COUNTRY),
      number: parsed.nationalNumber,
    };
  }
  return { country: DEFAULT_COUNTRY, number: value.replace(/\D/g, '') };
}

export function PhoneField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const initial = parseValue(value);
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [number, setNumber] = useState(initial.number);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selectedCountry = countries.find((item) => item.code === country) || countries[0];
  const valid = !number || isValidPhoneNumber(number, country);
  const filteredCountries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? countries.filter((item) => `${item.name} ${item.code} ${item.callingCode}`.toLowerCase().includes(query))
      : countries;
  }, [search]);

  function updatePhone(nextCountry: CountryCode, nextNumber: string) {
    const digits = nextNumber.replace(/\D/g, '');
    setCountry(nextCountry);
    setNumber(digits);
    onChange(digits ? `+${getCountryCallingCode(nextCountry)}${digits}` : '');
  }

  function chooseCountry(nextCountry: CountryCode) {
    updatePhone(nextCountry, number);
    setPickerOpen(false);
    setSearch('');
  }

  function updateNumber(input: string) {
    if (input.trim().startsWith('+')) {
      const parsed = parsePhoneNumberFromString(input.trim());
      if (parsed?.country) {
        updatePhone(parsed.country, parsed.nationalNumber);
        return;
      }
    }
    updatePhone(country, input);
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>Phone number</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Country calling code ${selectedCountry?.callingCode || ''}`}
          onPress={() => setPickerOpen(true)}
          style={styles.countryButton}
        >
          <Text style={styles.countryCode}>{selectedCountry?.callingCode}</Text>
          <Text style={styles.countryChevron}>⌄</Text>
        </Pressable>
        <TextInput
          accessibilityLabel="Phone number"
          accessibilityHint={valid ? 'Enter the local phone number without the country code' : 'Enter a valid local number for the selected country'}
          autoComplete="tel-national"
          keyboardType="phone-pad"
          maxLength={15}
          onChangeText={updateNumber}
          placeholder="Local number"
          placeholderTextColor={colors.muted}
          style={[styles.input, !valid && styles.invalidInput]}
          value={number}
        />
      </View>
      <Text style={[styles.hint, number ? (valid ? styles.validHint : styles.invalidHint) : null]}>
        {number
          ? valid
            ? `Valid ${selectedCountry?.name || 'international'} number`
            : `Enter a valid local number for ${selectedCountry?.name || 'this country'}`
          : `Select a country code${selectedCountry ? ` (${selectedCountry.callingCode})` : ''}`}
      </Text>
      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose country code</Text>
              <Pressable accessibilityRole="button" onPress={() => setPickerOpen(false)} hitSlop={12}>
                <Text style={styles.closeButton}>×</Text>
              </Pressable>
            </View>
            <TextInput
              autoCapitalize="none"
              onChangeText={setSearch}
              placeholder="Search country or code"
              placeholderTextColor={colors.muted}
              style={styles.search}
              value={search}
            />
            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item.code}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable onPress={() => chooseCountry(item.code)} style={styles.countryOption}>
                  <Text style={styles.optionName}>{item.name}</Text>
                  <Text style={styles.optionCode}>{item.callingCode}</Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  countryButton: { width: 88, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: '#d9decd', borderRadius: 12, backgroundColor: colors.white },
  countryCode: { color: colors.midnight, fontSize: 15, fontWeight: '800' },
  countryChevron: { color: colors.muted, fontSize: 17 },
  input: { flex: 1, minHeight: 46, paddingHorizontal: 13, borderWidth: 1, borderColor: '#d9decd', borderRadius: 12, backgroundColor: colors.white, color: colors.ink, fontSize: 15 },
  invalidInput: { borderColor: '#d76b5e' },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  validHint: { color: colors.success },
  invalidHint: { color: colors.danger },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(16, 24, 39, .48)' },
  modalCard: { maxHeight: '82%', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 26, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.paper },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  modalTitle: { color: colors.midnight, fontSize: 18, fontWeight: '800' },
  closeButton: { color: colors.muted, fontSize: 30, lineHeight: 32 },
  search: { minHeight: 44, marginBottom: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.white, color: colors.ink },
  countryOption: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  optionName: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  optionCode: { color: colors.green, fontSize: 14, fontWeight: '800' },
});
