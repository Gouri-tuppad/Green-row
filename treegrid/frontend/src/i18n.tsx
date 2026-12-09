import { createContext, ReactNode, useContext, useState } from "react";

// Kannada labels are a first draft: have a native speaker review them before release.
const KN: Record<string, string> = {
  land: "ಭೂಮಿ", plan: "ನೆಡುವ ಯೋಜನೆ", kit: "ಯೋಜನೆ ಕಿಟ್", lri: "ಭೂ ಸಂಪನ್ಮೂಲ", fruits: "FRUITS",
  crop: "ಬೆಳೆ ಸಮೀಕ್ಷೆ", bhoomi: "ಭೂಮಿ ಸೌಲಭ್ಯಗಳು", kisan: "ರೈತ ಸಾಧನಗಳು",
  search: "ಹುಡುಕಿ", owner: "ಮಾಲೀಕರು", survey: "ಸರ್ವೆ ನಂ.", hissa: "ಹಿಸ್ಸಾ ನಂ.",
  district: "ಜಿಲ್ಲೆ", taluk: "ತಾಲ್ಲೂಕು", village: "ಗ್ರಾಮ", tree: "ಮರ", trees: "ಮರಗಳು",
  spacing: "ಅಂತರ", login: "ಲಾಗಿನ್", logout: "ಹೊರಗೆ", save: "ಉಳಿಸಿ", back: "ಹಿಂದೆ",
  extent: "ವಿಸ್ತೀರ್ಣ", revenue: "ಕಂದಾಯ", soil: "ಮಣ್ಣು", phone: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
};

type Lang = "en" | "kn";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: string, en: string) => string }>(
  { lang: "en", setLang: () => {}, t: (_k, en) => en },
);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>((localStorage.getItem("tg_lang") as Lang) || "en");
  const set = (l: Lang) => { localStorage.setItem("tg_lang", l); setLang(l); };
  const t = (k: string, en: string) => (lang === "kn" && KN[k]) || en;
  return <Ctx.Provider value={{ lang, setLang: set, t }}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
