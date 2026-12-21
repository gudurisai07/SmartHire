import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import * as SecureStore from 'expo-secure-store';

export type LanguageOption = 'English' | 'हिन्दी' | 'తెలుగు';

export type NotificationPreferences = {
  jobAlerts: boolean;
  applicationUpdates: boolean;
  interviewReminders: boolean;
  recruiterMessages: boolean;
  general: boolean;
};

export type SettingsValue = {
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  language: LanguageOption;
  setLanguage: (value: LanguageOption) => void;
  notifications: NotificationPreferences;
  setNotification: (key: keyof NotificationPreferences, value: boolean) => void;
};

const STORAGE_KEY = 'smarthire_settings_v1';

const defaultNotifications: NotificationPreferences = {
  jobAlerts: true,
  applicationUpdates: true,
  interviewReminders: true,
  recruiterMessages: true,
  general: false,
};

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: PropsWithChildren) {
  const [darkMode, setDarkModeState] = useState(false);
  const [language, setLanguageState] = useState<LanguageOption>('English');
  const [notifications, setNotifications] = useState<NotificationPreferences>(defaultNotifications);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((saved) => {
        if (!saved) return;
        const parsed = JSON.parse(saved) as Partial<SettingsValue>;
        if (typeof parsed.darkMode === 'boolean') setDarkModeState(parsed.darkMode);
        if (parsed.language) setLanguageState(parsed.language as LanguageOption);
        if (parsed.notifications) setNotifications({ ...defaultNotifications, ...parsed.notifications });
      })
      .catch(() => undefined)
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify({ darkMode, language, notifications }))
      .catch(() => undefined);
  }, [darkMode, language, notifications, hydrated]);

  const value = useMemo<SettingsValue>(() => ({
    darkMode,
    setDarkMode: setDarkModeState,
    language,
    setLanguage: setLanguageState,
    notifications,
    setNotification: (key, setting) =>
      setNotifications((current) => ({ ...current, [key]: setting })),
  }), [darkMode, language, notifications]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside SettingsProvider');
  return context;
}
