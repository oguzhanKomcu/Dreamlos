import React, { useEffect, useMemo, useState, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import createContextHook from "@nkzw/create-context-hook";
import { I18N_DICTIONARIES, I18nKey, SupportedLocale } from "@/constants/i18n";

interface LocaleContextType {
  locale: SupportedLocale;
  setLocale: (l: SupportedLocale) => Promise<void>;
  t: (key: I18nKey, params?: Record<string, string | number>) => string;
  ready: boolean;
}

const STORAGE_KEY = "app_locale";

export const [LocaleProvider, useLocale] = createContextHook<LocaleContextType>(() => {
  const [locale, setLocaleState] = useState<SupportedLocale>("tr");
  const [ready, setReady] = useState<boolean>(false);

  useEffect(() => {
    void (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === "en" || saved === "tr") {
          setLocaleState(saved);
        }
      } catch (e) {
        console.log("Locale load error", e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const setLocale = useCallback(async (l: SupportedLocale) => {
    try {
      setLocaleState(l);
      await AsyncStorage.setItem(STORAGE_KEY, l);
    } catch (e) {
      console.log("Locale save error", e);
    }
  }, []);

  const t = useCallback((key: I18nKey, params?: Record<string, string | number>) => {
    const dict = I18N_DICTIONARIES[locale] ?? I18N_DICTIONARIES.tr;
    const fallbackDict = I18N_DICTIONARIES.en;
    const template = (dict[key] ?? fallbackDict[key] ?? key) as string;
    if (!params) return template;
    return Object.keys(params).reduce((acc, k) => acc.replaceAll(`{${k}}`, String(params[k])), template);
  }, [locale]);

  return {
    locale,
    setLocale,
    t,
    ready,
  };
});
