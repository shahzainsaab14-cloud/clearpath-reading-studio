// One global student profile, stored only in this browser (localStorage).
// Language, country, currency and grade scale stay in sync across every
// ClearStudent tab, so the 6 tools feel like one app, not 6 calculators.
export type GradeScale = 10 | 100 | 4;
export type CurrencyCode = "EUR" | "USD" | "GBP";
export type StudentProfile = {
  language: string;
  country: string;
  currency: CurrencyCode;
  gradeScale: GradeScale;
  // Guided-plan shared state: one connected student plan across tabs.
  moneyGap?: number;
  moneyGapCurrency?: CurrencyCode;
  localNeed?: string;
  formSentence?: string;
  gradeAverage?: number;
  gradeTarget?: number;
  // Judge Demo Mode: example student plan filled across all 5 tools.
  judgeDemo?: boolean;
};

export const STUDENT_PROFILE_KEY = "clearstudent-student-profile";
export const STUDENT_PROFILE_EVENT = "clearstudent-student-profile";

const EURO_COUNTRIES = new Set(
  "IT ES FR DE PT NL BE CH AT IE GR FI EE LV LT LU MT CY SK SI HR".split(" "),
);
// Switzerland is not euro, but CHF is outside the €/$/£ set; keep EUR there.
const DOLLAR_COUNTRIES = new Set("US CA AU NZ".split(" "));

export function currencyForCountry(country: string): CurrencyCode {
  if (country === "GB") return "GBP";
  if (DOLLAR_COUNTRIES.has(country)) return "USD";
  if (EURO_COUNTRIES.has(country)) return "EUR";
  return "EUR";
}

export function gradeScaleForCountry(country: string): GradeScale {
  if (country === "US") return 4;
  if (country === "GB" || country === "PK" || country === "IN" || country === "BD" || country === "CA") return 100;
  return 10;
}

export const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
};

const MAIN_LANGS=new Set(["en","it","ur","es","fr","de","pt","ar","hi","pa","uk","zh-CN"]);
const validLang=(v:unknown)=>typeof v==="string"&&MAIN_LANGS.has(v)?v:"en";
const DEFAULT_PROFILE: StudentProfile = {
  language: "en",
  country: "IT",
  currency: "EUR",
  gradeScale: 10,
};

export function readStudentProfile(): StudentProfile {
  try {
    const raw = localStorage.getItem(STUDENT_PROFILE_KEY);
    const savedLanguage = localStorage.getItem("clearread-language");
    if (!raw) {
      return { ...DEFAULT_PROFILE, language: validLang(savedLanguage) };
    }
    const parsed = JSON.parse(raw) as Partial<StudentProfile>;
    return {
      language: validLang(parsed.language) !== "en" ? validLang(parsed.language) : validLang(savedLanguage),
      country: typeof parsed.country === "string" && parsed.country ? parsed.country : "IT",
      currency: parsed.currency === "USD" || parsed.currency === "GBP" ? parsed.currency : "EUR",
      gradeScale: parsed.gradeScale === 100 || parsed.gradeScale === 4 ? parsed.gradeScale : 10,
      moneyGap: typeof parsed.moneyGap === "number" && parsed.moneyGap > 0 ? parsed.moneyGap : undefined,
      moneyGapCurrency: parsed.moneyGapCurrency === "USD" || parsed.moneyGapCurrency === "GBP" ? parsed.moneyGapCurrency : "EUR",
      localNeed: typeof parsed.localNeed === "string" && parsed.localNeed ? parsed.localNeed : undefined,
      formSentence: typeof parsed.formSentence === "string" && parsed.formSentence ? parsed.formSentence.slice(0, 480) : undefined,
      gradeAverage: typeof parsed.gradeAverage === "number" && parsed.gradeAverage > 0 ? parsed.gradeAverage : undefined,
      gradeTarget: typeof parsed.gradeTarget === "number" && parsed.gradeTarget > 0 ? parsed.gradeTarget : undefined,
      judgeDemo: parsed.judgeDemo === true ? true : undefined,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function updateStudentProfile(patch: Partial<StudentProfile>): StudentProfile {
  const next = { ...readStudentProfile(), ...patch };
  try {
    localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(next));
  } catch {
    /* private mode: profile still works for this session via the event */
  }
  try {
    window.dispatchEvent(new CustomEvent<StudentProfile>(STUDENT_PROFILE_EVENT, { detail: next }));
  } catch {
    /* ignore */
  }
  return next;
}

/** Country picked anywhere: currency + grade scale follow that country. */
export function syncProfileToCountry(country: string): StudentProfile {
  return updateStudentProfile({
    country,
    currency: currencyForCountry(country),
    gradeScale: gradeScaleForCountry(country),
  });
}
