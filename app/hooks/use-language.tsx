import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { blend } from "~/lib/blend";
import {
  type Language,
  type TranslationKey,
  defaultLanguage,
  detectClientLanguage,
  fontsHref,
  languageCookie,
  languages,
  translations,
} from "~/lib/i18n";

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const FONT_PATIENCE = 1500;

async function loadFonts(language: Language) {
  const info = languages[language];
  if (!("script" in info)) return;
  const href = fontsHref(info.script);
  if (![...document.styleSheets].some((sheet) => sheet.href === href)) {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
    const loaded = new Promise((resolve) => (link.onload = link.onerror = resolve));
    document.head.append(link);
    await loaded;
  }
  const text = Object.values(translations[language]).join("");
  await Promise.allSettled([
    document.fonts.load(`500 1em "Noto Serif ${info.script}"`, text),
    document.fonts.load(`400 1em "Noto Sans ${info.script}"`, text),
  ]);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(defaultLanguage);
  const chosenRef = useRef<Language>(defaultLanguage);

  useEffect(() => {
    const detected = detectClientLanguage();
    chosenRef.current = detected;
    if (detected !== defaultLanguage) {
      loadFonts(detected).finally(() => {
        if (chosenRef.current === detected) {
          setLanguageState(detected);
          document.documentElement.lang = languages[detected].tag;
        }
      });
    }
  }, []);

  const setLanguage = useCallback(async (next: Language) => {
    chosenRef.current = next;
    document.cookie = `${languageCookie}=${next}; path=/; max-age=31536000; samesite=lax`;
    await Promise.race([
      loadFonts(next),
      new Promise((resolve) => setTimeout(resolve, FONT_PATIENCE)),
    ]);
    if (chosenRef.current !== next) return;
    blend(() => {
      setLanguageState(next);
      document.documentElement.lang = languages[next].tag;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey) => translations[language][key],
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
