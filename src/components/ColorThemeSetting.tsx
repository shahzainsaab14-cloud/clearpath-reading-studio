import { useEffect, useState } from "react";
import { Palette } from "lucide-react";

export const COLOR_THEMES = ["teal", "blue", "red", "purple", "dark"] as const;
export type ColorTheme = (typeof COLOR_THEMES)[number];
const KEY = "clearstudent-color-theme";
const SWATCH: Record<ColorTheme, string> = {
  teal: "#0f766e", blue: "#1d4ed8", red: "#b91c1c", purple: "#7e22ce", dark: "#111827",
};
// [Color theme, Teal, Blue, Red, Purple, Dark] for the 12 main languages.
const LABELS: Record<string, string[]> = {
  en: ["Color theme", "Teal", "Blue", "Red", "Purple", "Dark"],
  it: ["Tema colore", "Verde acqua", "Blu", "Rosso", "Viola", "Scuro"],
  ur: ["رنگ کا تھیم", "فیروزی", "نیلا", "سرخ", "جامنی", "گہرا"],
  es: ["Tema de color", "Verde azulado", "Azul", "Rojo", "Morado", "Oscuro"],
  fr: ["Thème couleur", "Sarcelle", "Bleu", "Rouge", "Violet", "Sombre"],
  de: ["Farbthema", "Türkis", "Blau", "Rot", "Lila", "Dunkel"],
  pt: ["Tema de cor", "Verde-azulado", "Azul", "Vermelho", "Roxo", "Escuro"],
  ar: ["سمة اللون", "أخضر مزرق", "أزرق", "أحمر", "بنفسجي", "داكن"],
  hi: ["रंग थीम", "टील", "नीला", "लाल", "बैंगनी", "गहरा"],
  pa: ["ਰੰਗ ਥੀਮ", "ਟੀਲ", "ਨੀਲਾ", "ਲਾਲ", "ਜਾਮਨੀ", "ਗੂੜ੍ਹਾ"],
  uk: ["Кольорова тема", "Бірюзова", "Синя", "Червона", "Фіолетова", "Темна"],
  "zh-CN": ["颜色主题", "青色", "蓝色", "红色", "紫色", "深色"],
};
function initialTheme(): ColorTheme {
  try {
    const saved = localStorage.getItem(KEY);
    if ((COLOR_THEMES as readonly string[]).includes(saved || "")) return saved as ColorTheme;
  } catch { /* ignore */ }
  return "teal";
}
function initialLang() {
  try { return localStorage.getItem("clearread-language") || "en"; } catch { return "en"; }
}
export function ColorThemeSetting() {
  const [theme, setTheme] = useState<ColorTheme>(initialTheme);
  const [lang, setLang] = useState(initialLang);
  const labels = LABELS[lang] || LABELS.en;
  useEffect(() => {
    document.documentElement.dataset.colorTheme = theme;
    document.documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
    try { localStorage.setItem(KEY, theme); } catch { /* ignore */ }
  }, [theme]);
  useEffect(() => {
    const onLang = (e: Event) => setLang((e as CustomEvent<string>).detail || initialLang());
    window.addEventListener("clearread-language", onLang);
    return () => window.removeEventListener("clearread-language", onLang);
  }, []);
  return (
    <div data-no-translate className="flex shrink-0 items-center gap-1.5 text-xs font-semibold" title={labels[0]}>
      <Palette size={16} aria-hidden="true" />
      <span className="hidden xl:inline">{labels[0]}</span>
      <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full border border-border" style={{ background: SWATCH[theme] }} />
      <select
        aria-label={labels[0]}
        value={theme}
        onChange={(e) => setTheme(e.target.value as ColorTheme)}
        className="h-10 w-[92px] min-w-0 rounded-full border border-input bg-card px-2.5 text-[11px] font-semibold text-foreground sm:w-[118px] sm:text-xs"
      >
        {COLOR_THEMES.map((t, i) => <option key={t} value={t}>{labels[i + 1]}</option>)}
      </select>
    </div>
  );
}
