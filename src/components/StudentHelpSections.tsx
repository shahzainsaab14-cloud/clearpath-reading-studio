import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGUAGE_OPTIONS, TRANSLATION_CACHE_KEY, TranslatePrivacyBadge, freeTranslate, initialSiteLanguage, isBadTranslation } from "./LanguageSetting";
import {
  CURRENCY_SYMBOL,
  STUDENT_PROFILE_EVENT,
  readStudentProfile,
  syncProfileToCountry,
  updateStudentProfile,
  type CurrencyCode,
  type GradeScale,
  type StudentProfile,
} from "./studentProfile";
import {
  BookOpenText,
  Calculator,
  ClipboardCopy,
  FileCheck2,
  GraduationCap,
  Languages,
  MapPin,
  WalletCards,
} from "lucide-react";

export type StudentSection = "read" | "money" | "form" | "language" | "grade" | "local";

// Journey order: 1 Understand School, 2 Paperwork & Local Aid,
// 3 Plan Money & Grades.
export const STUDENT_SECTIONS: Array<{ id: StudentSection; label: string; group?: string }> = [
  { id: "read", label: "Read", group: "1 · Understand School" },
  { id: "language", label: "Language Help" },
  { id: "form", label: "Form Help", group: "2 · Paperwork & Local Aid" },
  { id: "local", label: "Local Help" },
  { id: "money", label: "Money Plan", group: "3 · Plan Money & Grades" },
  { id: "grade", label: "Grade Plan" },
];

function numberValue(value: string) {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function Field({
  label,
  value,
  onChange,
  suffix,
  min = "0",
  step = "any",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suffix?: string;
  min?: string;
  step?: string;
}) {
  return (
    <label className="block text-base font-semibold">
      {label}
      <span className="relative mt-2 block">
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`no-number-spinner min-h-12 w-full rounded-lg border border-input bg-background pl-3 text-lg text-foreground ${suffix ? "pr-20" : "pr-3"}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-muted-foreground">
            {suffix}
          </span>
        )}
      </span>
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputMode?: "text" | "numeric" | "decimal";
}) {
  return (
    <label className="block text-base font-semibold">
      {label}
      <input
        type="text"
        inputMode={inputMode}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg text-foreground"
      />
    </label>
  );
}

type GradBuddyAnswer = {
  context?: { college_name?: string };
  defaults?: {
    costs?: { total?: number; years?: number };
    aid?: { grants?: number };
  };
  headline?: { total_borrowed?: number; monthly_payment?: number };
  explanation?: { title?: string; lead?: string; details?: string[]; fixes?: string[] };
  link?: { url?: string };
  partner_note?: string;
};

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function GradBuddyPlan() {
  const [college, setCollege] = useState("University of Minnesota");
  const [major, setMajor] = useState("Economics");
  const [state, setState] = useState("MN");
  const [familyIncome, setFamilyIncome] = useState("48000");
  const [parentContribution, setParentContribution] = useState("");
  const [workContribution, setWorkContribution] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<GradBuddyAnswer | null>(null);

  async function getPlan() {
    setLoading(true);
    setError("");
    setAnswer(null);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45000);
    try {
      const collegeText = college.trim();
      const collegeValue = /^university of minnesota( twin cities)?$/i.test(collegeText)
        ? 174066
        : /^\d+$/.test(collegeText)
          ? Number(collegeText)
          : collegeText;
      const person: Record<string, string | number> = {
        college: collegeValue,
        major: major.trim(),
        state: state.trim().toUpperCase(),
        family_income: numberValue(familyIncome),
      };
      if (parentContribution.trim()) person.parent_contribution = numberValue(parentContribution);
      if (workContribution.trim())
        person.student_employment_contribution = numberValue(workContribution);

      const response = await fetch("https://plan.gradbuddy.io/v1/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ partner: "clearread", person }),
        signal: controller.signal,
      });
      const data = (await response.json().catch(() => null)) as
        | (GradBuddyAnswer & { message?: string; error?: string; suggestions?: string[] })
        | null;
      if (!response.ok || !data) {
        const suggestion = data?.suggestions?.length
          ? ` Try: ${data.suggestions.slice(0, 3).join(", ")}.`
          : "";
        throw new Error(
          `${data?.message || data?.error || `GradBuddy returned ${response.status}.`}${suggestion}`,
        );
      }
      setAnswer(data);
    } catch (caught) {
      setError(
        caught instanceof DOMException && caught.name === "AbortError"
          ? "GradBuddy took too long. Your Simple Local Budget still works — try again in a minute."
          : caught instanceof Error
            ? `${caught.message} Your Simple Local Budget still works.`
            : "GradBuddy could not be reached. Your Simple Local Budget still works.",
      );
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }

  return (
    <section
      className="mt-6 rounded-xl border border-primary/40 bg-card p-5 sm:p-7 help-card"
      aria-label="GradBuddy student loan plan"
    >
      <h2 className="flex items-center gap-2 text-2xl font-bold">
        <GraduationCap aria-hidden="true" /> Real GradBuddy plan (US colleges)
      </h2>
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        For a US college, GradBuddy estimates costs, grants and loans, then makes a full plan.
        The example below is ready — press the button, or change it to your college and major.
      </p>
      <div className="mt-6 grid items-end gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <TextField
          label="College name"
          value={college}
          onChange={setCollege}
          placeholder="University of Minnesota"
        />
        <TextField label="Major" value={major} onChange={setMajor} placeholder="Economics" />
        <TextField label="US state" value={state} onChange={setState} placeholder="MN" />
        <Field
          label="Family income each year"
          value={familyIncome}
          onChange={setFamilyIncome}
          suffix="$ / year"
        />
        <Field
          label="Family can pay each year (optional)"
          value={parentContribution}
          onChange={setParentContribution}
          suffix="$ / year"
        />
        <Field
          label="Student work can pay each year (optional)"
          value={workContribution}
          onChange={setWorkContribution}
          suffix="$ / year"
        />
      </div>
      <p className="mt-5 rounded-lg bg-secondary p-4 text-base leading-7">
        <strong>Privacy:</strong> nothing is sent until you press the button. Then these numbers,
        including family income, go to GradBuddy to make the plan. ClearStudent does not store them.
        GradBuddy says family income is used only to estimate grants and is not kept in the plan
        link or logs.
      </p>
      <button
        type="button"
        onClick={getPlan}
        disabled={loading || !college.trim() || !major.trim() || !state.trim()}
        className="mt-5 min-h-12 rounded-lg bg-primary px-6 text-lg font-bold text-primary-foreground disabled:opacity-50 help-primary-button"
      >
        {loading ? "Making your GradBuddy plan…" : "Get GradBuddy Plan"}
      </button>
      {loading && (
        <p className="mt-3 text-base text-muted-foreground" aria-live="polite">
          This can take a few seconds. GradBuddy is solving the loan plan.
        </p>
      )}
      {error && (
        <p className="mt-5 rounded-lg bg-secondary p-4 text-base font-semibold leading-7" role="alert">
          {error}
        </p>
      )}
      {answer && (
        <div className="mt-6 rounded-xl border border-primary/30 bg-accent p-5 sm:p-7 help-card" aria-live="polite">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">
            GradBuddy plan{answer.context?.college_name ? ` — ${answer.context.college_name}` : ""}
          </p>
          {answer.explanation?.title && (
            <h3 className="mt-3 text-2xl font-bold leading-9">{answer.explanation.title}</h3>
          )}
          {answer.explanation?.lead && (
            <p className="mt-3 text-lg leading-8">{answer.explanation.lead}</p>
          )}
          <dl className="mt-5 grid gap-4 text-lg sm:grid-cols-2">
            {typeof answer.defaults?.costs?.total === "number" && (
              <div>
                <dt className="text-muted-foreground">Estimated cost each year</dt>
                <dd className="text-2xl font-bold">{dollars.format(answer.defaults.costs.total)}</dd>
              </div>
            )}
            {typeof answer.defaults?.aid?.grants === "number" && (
              <div>
                <dt className="text-muted-foreground">Estimated grants each year</dt>
                <dd className="text-2xl font-bold">{dollars.format(answer.defaults.aid.grants)}</dd>
              </div>
            )}
            {typeof answer.headline?.total_borrowed === "number" && (
              <div>
                <dt className="text-muted-foreground">Total borrowed</dt>
                <dd className="text-2xl font-bold">
                  {dollars.format(answer.headline.total_borrowed)}
                </dd>
              </div>
            )}
            {typeof answer.headline?.monthly_payment === "number" && (
              <div>
                <dt className="text-muted-foreground">Suggested monthly payment</dt>
                <dd className="text-2xl font-bold">
                  {dollars.format(answer.headline.monthly_payment)}
                </dd>
              </div>
            )}
          </dl>
          {answer.explanation?.details?.map((detail) => (
            <p key={detail} className="mt-3 text-base leading-7">
              {detail}
            </p>
          ))}
          {answer.explanation?.fixes?.map((fix) => (
            <p key={fix} className="mt-3 text-base font-semibold leading-7">
              {fix}
            </p>
          ))}
          {answer.link?.url && (
            <a
              href={answer.link.url}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-primary px-6 text-lg font-bold text-primary-foreground help-primary-button"
            >
              Open my full GradBuddy plan
            </a>
          )}
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Estimate for learning only, not financial advice. Check real costs and loan papers
            before you sign anything.
          </p>
        </div>
      )}
    </section>
  );
}

function CheckList({ title, items }: { title: string; items: string[] }) {
  const [checked, setChecked] = useState<boolean[]>(() => items.map(() => false));
  return (
    <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 help-card">
      <h3 className="text-xl font-bold">{title}</h3>
      <div className="mt-4 space-y-3">
        {items.map((item, index) => (
          <label key={item} className="flex cursor-pointer items-start gap-3 text-base leading-7">
            <input
              type="checkbox"
              className="mt-1.5 h-5 w-5 shrink-0 accent-teal-700"
              checked={checked[index] ?? false}
              onChange={() =>
                setChecked((current) =>
                  current.map((value, itemIndex) => (itemIndex === index ? !value : value)),
                )
              }
            />
            <span className={checked[index] ? "text-muted-foreground line-through" : ""}>{item}</span>
          </label>
        ))}
      </div>
    </section>
  );
}

function CopyButton({ text, label = "Copy", disabled = false }: { text: string; label?: string; disabled?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled || !text}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-input bg-background px-4 text-sm font-bold hover:bg-secondary disabled:opacity-50"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
    >
      <ClipboardCopy size={16} aria-hidden="true" />
      {copied ? "Copied ✓" : label}
    </button>
  );
}

function SectionShell({
  icon,
  title,
  intro,
  children,
}: {
  icon: ReactNode;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="student-help mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-3xl">
        <div className="flex items-center gap-3 text-primary">
          {icon}
          <p className="text-sm font-bold uppercase tracking-[0.14em]">Student help</p>
        </div>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">{intro}</p>
      </div>
      <div className="mt-8">{children}</div>
    </main>
  );
}

function useStudentProfile() {
  const [profile, setProfile] = useState<StudentProfile>(() => readStudentProfile());
  useEffect(() => {
    const onProfile = (event: Event) => {
      const detail = (event as CustomEvent<StudentProfile>).detail;
      if (detail) setProfile(detail);
    };
    window.addEventListener(STUDENT_PROFILE_EVENT, onProfile);
    return () => window.removeEventListener(STUDENT_PROFILE_EVENT, onProfile);
  }, []);
  return profile;
}

function SamplePill({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 rounded-full border border-dashed border-primary px-5 text-base font-bold text-primary hover:bg-accent"
    >
      Load sample student
    </button>
  );
}

function MoneyPlan({ onNavigate }: { onNavigate?: (section: StudentSection) => void }) {
  const profile = useStudentProfile();
  const currency = profile.currency;
  const symbol = CURRENCY_SYMBOL[currency];
  const moneyFmt = useMemo(
    () => new Intl.NumberFormat(currency === "USD" ? "en-US" : currency === "GBP" ? "en-GB" : "en-IE", { style: "currency", currency, maximumFractionDigits: 0 }),
    [currency],
  );
  const [mode, setMode] = useState<"local" | "gradbuddy">("local");
  const [years, setYears] = useState("3");
  const [tuition, setTuition] = useState("1500");
  const [living, setLiving] = useState("2500");
  const [grants, setGrants] = useState("1000");
  const [family, setFamily] = useState("2000");
  const [loan, setLoan] = useState("2000");
  const [interest, setInterest] = useState("4");
  const [loanYears, setLoanYears] = useState("5");
  const [preset, setPreset] = useState("commuter");
  const moneyPresets: Array<[string, string, Record<string,string>]> = [
    ["commuter", "Commuter Student", { years:"3", tuition:"1500", living:"2500", grants:"1000", family:"2000", loan:"2000", interest:"4", loanYears:"5" }],
    ["dorm", "Out-of-Town Dorm Student", { years:"3", tuition:"3000", living:"8000", grants:"2000", family:"3000", loan:"9000", interest:"4", loanYears:"7" }],
    ["working", "Working Part-Time", { years:"4", tuition:"1500", living:"4500", grants:"500", family:"1000", loan:"4000", interest:"4", loanYears:"5" }],
  ];
  const applyPreset = (id: string, values: Record<string,string>) => {
    setPreset(id); setMode("local");
    setYears(values.years); setTuition(values.tuition); setLiving(values.living);
    setGrants(values.grants); setFamily(values.family); setLoan(values.loan);
    setInterest(values.interest); setLoanYears(values.loanYears);
  };

  const result = useMemo(() => {
    const studyYears = Math.max(1, numberValue(years));
    const totalCost = studyYears * (numberValue(tuition) + numberValue(living));
    const freeAndFamily = studyYears * (numberValue(grants) + numberValue(family));
    const stillNeeded = Math.max(0, totalCost - freeAndFamily);
    const loanUsed = Math.min(numberValue(loan), stillNeeded);
    const months = Math.max(1, Math.round(numberValue(loanYears) * 12));
    const monthlyRate = numberValue(interest) / 100 / 12;
    const monthlyPayment =
      loanUsed === 0
        ? 0
        : monthlyRate === 0
          ? loanUsed / months
          : (loanUsed * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
    const gapAfterLoan = Math.max(0, stillNeeded - loanUsed);
    return { totalCost, freeAndFamily, stillNeeded, loanUsed, monthlyPayment, gapAfterLoan };
  }, [family, grants, interest, living, loan, loanYears, tuition, years]);

  const verdict =
    result.stillNeeded === 0
      ? "Good plan: grants and family money cover the full cost. Keep checking free help every year."
      : result.gapAfterLoan === 0
        ? "Possible plan: the loan covers the gap. Check the monthly payment is safe before you sign."
        : `Not covered yet: you still need ${moneyFmt.format(result.gapAfterLoan)}. Look for more grants, cheaper living costs, part-time work, or a smaller-cost school.`;

  const uncovered = result.gapAfterLoan > 0 ? result.gapAfterLoan : result.stillNeeded;
  useEffect(() => {
    if (uncovered > 0 && (profile.moneyGap !== uncovered || profile.moneyGapCurrency !== currency)) {
      updateStudentProfile({ moneyGap: uncovered, moneyGapCurrency: currency });
    } else if (uncovered === 0 && profile.moneyGap) {
      updateStudentProfile({ moneyGap: undefined });
    }
  }, [uncovered, currency, profile.moneyGap, profile.moneyGapCurrency]);

  return (
    <SectionShell
      icon={<WalletCards size={28} aria-hidden="true" />}
      title="Money Plan"
      intro="See the full school cost in simple numbers. This includes free help and scholarships, so you do not plan a loan before checking free money first."
    >
      <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-border bg-secondary/60 p-2" role="group" aria-label="Choose one way to plan">
        {([
          ["local", "Simple Local Budget"],
          ["gradbuddy", "US University Estimator (GradBuddy)"],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
            className={`min-h-12 flex-1 rounded-xl border px-4 text-base font-bold ${mode === value ? "border-primary bg-primary text-primary-foreground shadow" : "border-transparent bg-transparent"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3" role="group" aria-label="Student presets">
        <span className="text-base font-bold">Start with a student like you</span>
        {moneyPresets.map(([id, label, values]) => (
          <button key={id} type="button" aria-pressed={preset === id} onClick={() => applyPreset(id, values)}
            className={`min-h-11 rounded-full border px-5 text-base font-bold ${preset === id ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className="text-base font-bold">Currency</span>
        {(["EUR", "USD", "GBP"] as CurrencyCode[]).map((code) => (
          <button key={code} type="button" aria-pressed={currency === code}
            onClick={() => updateStudentProfile({ currency: code })}
            className={`min-h-11 rounded-full border px-5 text-base font-bold ${currency === code ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}>
            {CURRENCY_SYMBOL[code]} {code}
          </button>
        ))}
        <SamplePill onClick={() => { setMode("local"); setYears("3"); setTuition("1500"); setLiving("4500"); setGrants("1000"); setFamily("2000"); setLoan("5000"); setInterest("4"); setLoanYears("5"); }} />
      </div>
      {mode === "local" ? (
      <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_0.9fr]">
        <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-7 help-card" aria-label="Education cost inputs">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <Calculator aria-hidden="true" /> Your numbers
          </h2>
          <div className="mt-6 grid items-end gap-5 sm:grid-cols-2">
            <Field label="Years of study" value={years} onChange={setYears} suffix="years" min="1" step="1" />
            <Field label="Tuition and fees each year" value={tuition} onChange={setTuition} suffix={`${symbol} / year`} />
            <Field label="Living, books and transport each year" value={living} onChange={setLiving} suffix={`${symbol} / year`} />
            <Field label="Grants and scholarships each year" value={grants} onChange={setGrants} suffix={`${symbol} / year`} />
            <Field label="Family can pay each year" value={family} onChange={setFamily} suffix={`${symbol} / year`} />
            <Field label="Loan you may take" value={loan} onChange={setLoan} suffix={`${symbol} total`} />
            <Field label="Loan interest" value={interest} onChange={setInterest} suffix="% / year" />
            <Field label="Years to repay loan" value={loanYears} onChange={setLoanYears} suffix="years" min="1" step="1" />
          </div>
          <p className="mt-6 rounded-lg bg-secondary p-4 text-base leading-7">
            <strong>Two ways:</strong> this calculator works locally for any school and any
            country. Use the switch above for the real GradBuddy US-college plan. No API
            key and no payment are needed.
          </p>
        </section>

        <section className="flex h-full flex-col rounded-xl border border-primary/30 bg-accent p-5 sm:p-7 help-card" aria-live="polite">
          <h2 className="text-2xl font-bold">Simple result</h2>
          <dl className="mt-6 space-y-5 text-lg">
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Total cost</dt>
              <dd className="text-2xl font-bold">{moneyFmt.format(result.totalCost)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Grants + family</dt>
              <dd className="text-2xl font-bold">{moneyFmt.format(result.freeAndFamily)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Money still needed</dt>
              <dd className="text-2xl font-bold">{moneyFmt.format(result.stillNeeded)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Loan monthly payment</dt>
              <dd className="text-2xl font-bold">{moneyFmt.format(result.monthlyPayment)}</dd>
            </div>
          </dl>
          <p className="mt-6 text-lg font-semibold leading-8">{verdict}</p>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Estimate only. Always read the real loan contract and ask an adult or school office
            before signing.
          </p>
          {uncovered > 0 && onNavigate && (
            <button type="button"
              onClick={() => { updateStudentProfile({ moneyGap: uncovered, moneyGapCurrency: currency, localNeed: "scholarship student help" }); onNavigate("local"); }}
              className="mt-5 min-h-12 rounded-lg bg-primary px-5 text-left text-base font-bold text-primary-foreground help-primary-button">
              Need help covering <span data-no-translate>{moneyFmt.format(uncovered)}</span>? Check free textbooks &amp; local grants in Local Help →
            </button>
          )}
        </section>
      </div>
      ) : (
        <GradBuddyPlan />
      )}

      <div className="mt-6 grid items-stretch gap-6 md:grid-cols-2">
        <CheckList
          title="Free help checklist"
          items={[
            "Ask the school office about fee discounts and payment in parts.",
            "Search scholarships for your city, region, school and family income.",
            "Ask about free or cheaper books, transport pass and school meals.",
            "Check deadlines and documents for every grant.",
            "Ask a teacher or school counsellor to check your plan.",
          ]}
        />
        <CheckList
          title="Before any loan"
          items={[
            "Write the total you must repay, not only the monthly payment.",
            "Check interest, fees and what happens if you pay late.",
            "Compare at least two options.",
            "Do not sign under pressure. Take the paper home and read it in ClearStudent.",
          ]}
        />
      </div>
    </SectionShell>
  );
}

type FormGuide = {
  label: string;
  fields: Array<[string, string, boolean?]>;
  documents: string[];
  sentence: string;
  sentenceLang: string;
  sentenceHeading: string;
  phrases?: string[];
};

type FormType = "school" | "grant" | "transport" | "exam" | "absence";
const ITALY_GUIDES: Record<FormType, FormGuide> = {
  school: {
    label: "School enrolment / school office form",
    fields: [
      ["Nome e cognome", "Student first name and family name.", true],
      ["Codice fiscale", "Italian tax code. Copy it exactly from the card/document.", true],
      ["Residenza", "Home address where the student officially lives.", true],
      ["Genitore / Tutore", "Parent or legal guardian who signs.", true],
      ["Firma", "Signature. A parent/guardian signs if the student is under 18.", true],
    ],
    documents: ["Student ID or passport", "Codice fiscale", "Parent/guardian ID", "Proof of address if asked", "Previous school report if asked"],
    sentence: "Buongiorno, può aiutarmi a compilare questo modulo? Non capisco questa parte.",
    sentenceLang: "it",
    sentenceHeading: "Copy this Italian sentence",
  },
  grant: {
    label: "Scholarship / free help form",
    fields: [
      ["ISEE", "Family income document used for many discounts and grants in Italy.", true],
      ["Scadenza", "Deadline. Send the form before this date.", true],
      ["Allegati", "Extra documents you must attach.", true],
      ["IBAN", "Bank account code for payment. Check every number slowly.", true],
      ["Autocertificazione", "A signed statement that your information is true.", true],
    ],
    documents: ["ISEE document", "Student ID and codice fiscale", "School enrolment proof", "Grades/report if asked", "Bank IBAN if payment is by bank"],
    sentence: "Buongiorno, vorrei sapere quali documenti servono per la borsa di studio e qual è la scadenza.",
    sentenceLang: "it",
    sentenceHeading: "Copy this Italian sentence",
  },
  transport: {
    label: "Student transport / bus pass form",
    fields: [
      ["Abbonamento", "Bus/train pass for a month or school year.", true],
      ["Tariffa studenti", "Student price. Ask if your school or family income gives a discount.", true],
      ["ISEE", "Family income document for transport discounts in many Italian cities.", true],
      ["Tessera", "Travel card with your photo/name. Keep it with the pass.", true],
      ["Scadenza", "Last day to renew or send the form.", true],
    ],
    documents: ["Student ID / school enrolment proof", "Codice fiscale", "Photo if asked", "ISEE if you ask for a discount", "Parent/guardian ID if under 18"],
    sentence: "Buongiorno, vorrei l'abbonamento studenti. Quali documenti servono e c'è uno sconto con ISEE?",
    sentenceLang: "it",
    sentenceHeading: "Copy this Italian sentence",
    phrases: ["Buongiorno, quanto costa l'abbonamento studenti per un mese?", "Buongiorno, dove posso rinnovare la tessera?"],
  },
  exam: {
    label: "Exam accommodation / disability request (DSA / IEP)",
    fields: [
      ["DSA / BES", "Learning difficulty / special educational needs. The school must know officially.", true],
      ["PDP", "Personal study plan made by school and family.", true],
      ["Strumenti compensativi", "Help tools allowed in tests, for example calculator or reading help.", true],
      ["Misure dispensative", "Things the student does not have to do, for example reading aloud in class.", true],
      ["Certificazione", "Official diagnosis/document. Give it only to the school office.", true],
    ],
    documents: ["Official certification/diagnosis", "PDP if you already have one", "Parent/guardian ID", "Previous school plan if asked"],
    sentence: "Buongiorno, vorrei chiedere gli strumenti compensativi per le verifiche. Quali documenti devo portare?",
    sentenceLang: "it",
    sentenceHeading: "Copy this Italian sentence",
    phrases: ["Buongiorno, possiamo fare un incontro per il PDP?", "Buongiorno, mio figlio/mia figlia ha una certificazione DSA. A chi devo consegnarla?"],
  },
  absence: {
    label: "Absence / late arrival note",
    fields: [
      ["Data", "The day of absence or late arrival.", true],
      ["Motivo", "Short true reason, for example illness or family reason.", true],
      ["Certificato medico", "Doctor certificate, only if the school asks for it.", true],
      ["Firma del genitore", "Parent/guardian signature.", true],
    ],
    documents: ["Signed note", "Doctor certificate if asked", "Student school diary/register if your school uses one"],
    sentence: "Buongiorno, mio figlio/mia figlia è stato/a assente per motivi di salute. Grazie.",
    sentenceLang: "it",
    sentenceHeading: "Copy this Italian sentence",
  },
};

// Country selector: Italy-specific words/documents appear ONLY for Italy.
// Every other country gets a generic checklist in the selected site language,
// plus a well-known local ID term with a caution where one is safe to name.
const COUNTRY_CODES = "IT PK IN BD US GB ES FR DE PT NL BE CH AT IE PL RO UA GR SE NO DK FI CZ SK HU HR SI RS BA AL XK ME MK BG LT LV EE IS LU MT CY TR RU EG MA DZ TN NG KE GH ZA SA AE QA KW IQ IR AF NP LK MM TH VN ID MY PH CN JP KR AU NZ CA MX BR AR CL CO PE VE".split(" ");
const regionNames = (() => {
  try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch { return null; }
})();
const COUNTRIES = COUNTRY_CODES.map((code) => {
  let name = code;
  try { name = regionNames?.of(code) || code; } catch { name = code; }
  return { code, name };
}).sort((a, b) => a.name.localeCompare(b.name));

const LANG_TO_COUNTRY: Record<string, string> = {
  it: "IT", ur: "PK", pa: "PK", ps: "PK", sd: "PK", hi: "IN", bn: "BD",
  es: "ES", fr: "FR", de: "DE", pt: "PT", nl: "NL", pl: "PL", ro: "RO",
  uk: "UA", ru: "RU", tr: "TR", ar: "EG", fa: "IR", "zh-CN": "CN",
  "zh-TW": "CN", ja: "JP", ko: "KR", id: "ID", ms: "MY", th: "TH",
  vi: "VN", sq: "AL", hr: "HR", sr: "RS", bs: "BA", bg: "BG", el: "GR",
  sv: "SE", no: "NO", da: "DK", fi: "FI", cs: "CZ", sk: "SK", hu: "HU",
  sl: "SI", mk: "MK", lt: "LT", lv: "LV", et: "EE", is: "IS", mt: "MT",
  ca: "ES", gl: "ES", eu: "ES", ne: "NP", si: "LK", my: "MM", sw: "KE",
  am: "EG", he: "US",
};

const ID_TERMS: Record<string, { field: string; meaning: string; document: string }> = {
  PK: {
    field: "B-Form / CNIC",
    meaning: "In Pakistan, a child may have a B-Form and a parent/guardian has a CNIC. Give copies only if the school officially asks.",
    document: "Child B-Form and parent/guardian CNIC, only if asked",
  },
  US: {
    field: "Social Security number (SSN)",
    meaning: "Only write an SSN if the official school form truly requires it. Never give it to a random website or person.",
    document: "Student ID or birth certificate if asked; SSN only if officially required",
  },
  GB: {
    field: "NHS number / National Insurance number",
    meaning: "Only give these if the school or official service asks for that exact number. Check who is asking first.",
    document: "Student ID or passport if asked; NHS/NI number only if officially asked",
  },
  IN: {
    field: "Aadhaar",
    meaning: "Only give Aadhaar details if the school officially asks. Do not share OTP codes with anyone.",
    document: "Student ID if asked; Aadhaar copy only if officially asked",
  },
};

const LOCAL_SENTENCES: Record<string, { sentence: string; lang: string }> = {
  PK: { sentence: "السلام علیکم، کیا آپ اس فارم کو بھرنے میں میری مدد کر سکتے ہیں؟ مجھے یہ حصہ سمجھ نہیں آ رہا۔", lang: "ur" },
  ES: { sentence: "Hola, ¿puede ayudarme a completar este formulario? No entiendo esta parte.", lang: "es" },
  FR: { sentence: "Bonjour, pouvez-vous m'aider à remplir ce formulaire ? Je ne comprends pas cette partie.", lang: "fr" },
  DE: { sentence: "Hallo, können Sie mir helfen, dieses Formular auszufüllen? Ich verstehe diesen Teil nicht.", lang: "de" },
  PT: { sentence: "Olá, pode ajudar-me a preencher este formulário? Não entendo esta parte.", lang: "pt" },
  IN: { sentence: "नमस्ते, क्या आप यह फॉर्म भरने में मेरी मदद कर सकते हैं? मुझे यह हिस्सा समझ नहीं आ रहा।", lang: "hi" },
  BD: { sentence: "আসসালামু আলাইকুম, এই ফর্মটি পূরণ করতে কি আমাকে সাহায্য করতে পারেন? এই অংশটি আমি বুঝতে পারছি না।", lang: "bn" },
  TR: { sentence: "Merhaba, bu formu doldurmama yardım edebilir misiniz? Bu kısmı anlamıyorum.", lang: "tr" },
  UA: { sentence: "Добрий день, чи можете допомогти мені заповнити цю форму? Я не розумію цю частину.", lang: "uk" },
  RO: { sentence: "Bună ziua, mă puteți ajuta să completez acest formular? Nu înțeleg această parte.", lang: "ro" },
  PL: { sentence: "Dzień dobry, czy może mi Pan/Pani pomóc wypełnić ten formularz? Nie rozumiem tej części.", lang: "pl" },
  EG: { sentence: "مرحبًا، هل يمكنك مساعدتي في ملء هذا النموذج؟ لا أفهم هذا الجزء.", lang: "ar" },
};

function genericGuides(countryCode: string): Record<FormType, FormGuide> {
  const id = ID_TERMS[countryCode] || {
    field: "National ID number",
    meaning: "Only write an ID number if the official form asks for it. Copy it exactly from the document.",
    document: "Student ID or passport if asked",
  };
  const local = LOCAL_SENTENCES[countryCode] || {
    sentence: "Hello, can you help me fill in this form? I do not understand this part.",
    lang: "en",
  };
  const base = { sentence: local.sentence, sentenceLang: local.lang, sentenceHeading: "Copy this sentence to ask for help" };
  return {
    school: {
      label: "School enrolment / school office form",
      fields: [
        ["Full name", "Student first name and family name, exactly as on the ID document."],
        ["Date of birth", "Day, month and year the student was born."],
        [id.field, id.meaning, Boolean(ID_TERMS[countryCode])],
        ["Home address", "Address where the student lives now."],
        ["Parent / guardian", "Parent or legal guardian who signs."],
        ["Signature", "Signature. A parent/guardian signs if the student is under 18."],
      ],
      documents: ["Student ID or passport", id.document, "Parent/guardian ID", "Proof of address if asked", "Previous school report if asked"],
      ...base,
    },
    grant: {
      label: "Scholarship / free help form",
      fields: [
        ["Family income proof", "A document that shows family income, if the grant asks for it."],
        ["Deadline", "Send the form before this date."],
        ["Attachments", "Extra documents you must attach."],
        ["Bank details", "Account details for payment. Check every number slowly and only give them to the official office."],
        [id.field, id.meaning, Boolean(ID_TERMS[countryCode])],
      ],
      documents: ["Family income proof if asked", "Student ID", id.document, "School enrolment proof", "Grades/report if asked"],
      ...base,
    },
    transport: {
      label: "Student transport / bus pass form",
      fields: [
        ["Student pass", "Bus/train pass for students, for a month or school year."],
        ["Student discount", "Lower price for students. Ask what proof you need."],
        ["School proof", "Document that shows you go to this school."],
        ["Photo card", "Travel card with your photo/name, if your city uses one."],
        ["Deadline", "Last day to apply or renew."],
        [id.field, id.meaning, Boolean(ID_TERMS[countryCode])],
      ],
      documents: ["Student ID / school enrolment proof", id.document, "Photo if asked", "Family income proof if you ask for a discount", "Parent/guardian ID if under 18"],
      ...base,
      phrases: ["Hello, how much is a student bus pass for one month?", "Hello, is there a discount for students or low-income families?"],
    },
    exam: {
      label: "Exam accommodation / disability request (DSA / IEP)",
      fields: [
        ["Accommodation", "Help allowed in a test, for example extra time or reading help."],
        ["IEP / support plan", "Official plan made by school and family for learning support."],
        ["Diagnosis / certification", "Official document about the learning difficulty. Give it only to the school office."],
        ["Extra time", "More minutes in a test, only if the plan allows it."],
        ["Assistive tools", "Tools allowed in tests, for example calculator or text reader."],
      ],
      documents: ["Official diagnosis/certification", "IEP/support plan if you have one", "Parent/guardian ID", "Previous school plan if asked"],
      ...base,
      phrases: ["Hello, I would like to ask for exam accommodations. Which documents do I need?", "Hello, can we make a meeting about my support plan?"],
    },
    absence: {
      label: "Absence / late arrival note",
      fields: [
        ["Date", "The day of absence or late arrival."],
        ["Reason", "Short true reason, for example illness or family reason."],
        ["Doctor note", "Medical certificate, only if the school asks for it."],
        ["Parent signature", "Parent/guardian signature."],
      ],
      documents: ["Signed note", "Doctor note if asked", "Student school diary/register if your school uses one"],
      ...base,
    },
  };
}

// Shared country for Form Help and Language Help. A country picked by hand
// sticks only for the site language it was picked in: switching the site
// language (for example to Punjabi) follows that language's country again
// (Pakistan), so Italy-only words never stay stuck on screen.
function useSharedCountry(siteLang: string) {
  const [manualLang, setManualLang] = useState(() => {
    try {
      const saved = localStorage.getItem("clearread-form-country-manual-lang");
      if (saved !== null) return saved;
      return localStorage.getItem("clearread-form-country-manual") === "1" ? "__legacy__" : "";
    } catch { return ""; }
  });
  const [country, setCountryState] = useState(() => {
    try {
      const lang = initialSiteLanguage();
      const manual = localStorage.getItem("clearread-form-country-manual-lang");
      const saved = localStorage.getItem("clearread-form-country");
      if (manual === lang && saved && COUNTRY_CODES.includes(saved)) return saved;
      return LANG_TO_COUNTRY[lang] || (saved && COUNTRY_CODES.includes(saved) ? saved : "IT");
    } catch { return "IT"; }
  });
  useEffect(() => {
    if (manualLang === siteLang) return;
    const mapped = LANG_TO_COUNTRY[siteLang];
    if (mapped) { setCountryState(mapped); syncProfileToCountry(mapped); }
  }, [siteLang, manualLang]);
  useEffect(() => { if (readStudentProfile().country !== country) syncProfileToCountry(country); }, [country]);
  useEffect(() => {
    try {
      localStorage.setItem("clearread-form-country", country);
      localStorage.setItem("clearread-form-country-manual", manualLang === siteLang ? "1" : "0");
      localStorage.setItem("clearread-form-country-manual-lang", manualLang);
    } catch { /* ignore */ }
  }, [country, manualLang, siteLang]);
  useEffect(() => {
    const onCountry = (event: Event) => {
      const detail = (event as CustomEvent<{ country: string; manualLang: string }>).detail;
      if (!detail || !COUNTRY_CODES.includes(detail.country)) return;
      setCountryState(detail.country);
      setManualLang(detail.manualLang);
    };
    window.addEventListener("clearread-form-country", onCountry);
    return () => window.removeEventListener("clearread-form-country", onCountry);
  }, []);
  const pickCountry = (code: string) => {
    syncProfileToCountry(code);
    setCountryState(code);
    setManualLang(siteLang);
    window.dispatchEvent(new CustomEvent("clearread-form-country", { detail: { country: code, manualLang: siteLang } }));
  };
  const followLanguageCountry = () => {
    setManualLang("");
    const mapped = LANG_TO_COUNTRY[siteLang];
    if (mapped) {
      setCountryState(mapped);
      window.dispatchEvent(new CustomEvent("clearread-form-country", { detail: { country: mapped, manualLang: "" } }));
    }
  };
  return { country, isManual: manualLang === siteLang, pickCountry, followLanguageCountry };
}

function countryLabelFor(country: string, siteLang: string) {
  const english = COUNTRIES.find((c) => c.code === country)?.name || country;
  try {
    return new Intl.DisplayNames([siteLang], { type: "region" }).of(country) || english;
  } catch { return english; }
}

function CountryPicker({ country, siteLang, onPick }: { country: string; siteLang: string; onPick: (code: string) => void }) {
  const [query, setQuery] = useState(() => countryLabelFor(country, siteLang));
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (!editing) setQuery(countryLabelFor(country, siteLang)); }, [country, siteLang, editing]);
  const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const aliases: Record<string, string[]> = {
    US: ["stati uniti", "estados unidos", "etats unis", "vereinigte staaten", "usa", "america", "amerika"],
    GB: ["regno unito", "reino unido", "royaume uni", "vereinigtes konigreich", "uk", "inglaterra", "inghilterra"],
    IT: ["italia", "italie", "italien"],
    ES: ["espana", "spagna", "espagne", "spanien"],
    FR: ["francia", "frankreich"],
    DE: ["germania", "alemania", "allemagne", "deutschland"],
    PT: ["portogallo", "portugal"],
    PK: ["pakistan"],
    CH: ["svizzera", "suiza", "suisse", "schweiz"],
    NL: ["paesi bassi", "paises bajos", "pays bas", "niederlande", "holland", "olanda"],
    BE: ["belgio", "belgica", "belgique", "belgien"],
    AT: ["austria", "osterreich"],
    PL: ["polonia", "pologne", "polen"],
    RO: ["romania", "rumania", "roumanie", "rumanien"],
    UA: ["ucrania", "ukraine"],
    TR: ["turchia", "turquia", "turquie", "turkei"],
    EG: ["egitto", "egipto", "egypte", "agypten"],
    MA: ["marocco", "marruecos", "maroc", "marokko"],
    CA: ["canada"],
    AU: ["australia"],
    BR: ["brasile", "brasil", "bresil", "brasilien"],
    MX: ["messico", "mexico", "mexique", "mexiko"],
  };
  const countryNames = (c: { code: string; name: string }) => [
    c.name,
    countryLabelFor(c.code, siteLang),
    countryLabelFor(c.code, "it"),
    countryLabelFor(c.code, "es"),
    countryLabelFor(c.code, "fr"),
    countryLabelFor(c.code, "de"),
    ...(aliases[c.code] || []),
  ];
  const q = norm(query);
  const matches = COUNTRIES.filter((c) =>
    countryNames(c).some((name) => norm(name).includes(q)),
  ).slice(0, 8);
  return (
    <div>
      <label className="block w-full max-w-xl text-base font-semibold">
        Country{" "}
        <span data-no-translate>— {countryLabelFor(country, siteLang)}</span>
        <span className="relative mt-2 block">
        <input
          value={query}
          onFocus={() => { setEditing(true); setQuery(""); }}
          onBlur={() => window.setTimeout(() => setEditing(false), 150)}
          onChange={(event) => {
            setQuery(event.target.value);
            const exact = COUNTRIES.find((c) =>
              countryNames(c).some((name) => norm(name) === norm(event.target.value)),
            );
            if (exact) onPick(exact.code);
          }}
          placeholder="Search country…"
          aria-label="Search country"
          className="min-h-12 w-full rounded-lg border border-input bg-card px-3 pr-12 text-lg"
        />
        {query && (
          <button type="button" aria-label="Clear country search"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => { setQuery(""); setEditing(true); }}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-input bg-background text-base font-bold">
            ×
          </button>
        )}
        </span>
      </label>
      {editing && query.trim() && (
        <div className="mt-3 flex max-w-xl flex-wrap gap-2">
          {matches.length === 0 && (
            <p className="text-base text-muted-foreground">No country found. Try Pakistan, Italy or Spain.</p>
          )}
          {matches.map((c) => (
            <button
              key={c.code}
              type="button"
              data-no-translate
              onClick={() => { onPick(c.code); setEditing(false); setQuery(countryLabelFor(c.code, siteLang)); }}
              className={`min-h-11 rounded-lg border px-4 text-base font-semibold ${c.code === country ? "border-primary bg-accent" : "border-input bg-card"}`}
            >
              {countryLabelFor(c.code, siteLang)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FormHelp() {
  const siteLang = useSiteLanguage();
  const profile = useStudentProfile();
  const [formType, setFormType] = useState<FormType>("school");
  const [paste, setPaste] = useState(() => readStudentProfile().formSentence || "");
  useEffect(() => { if (profile.formSentence) setPaste(profile.formSentence); }, [profile.formSentence]);
  const [simple, setSimple] = useState("");
  const [simpleStatus, setSimpleStatus] = useState("");
  const [simpleLoading, setSimpleLoading] = useState(false);
  const { country, isManual: manual, pickCountry, followLanguageCountry } = useSharedCountry(siteLang);
  const countryLabel = countryLabelFor(country, siteLang);
  const guides = country === "IT" ? ITALY_GUIDES : genericGuides(country);
  const guide = guides[formType];
  const simplify = async () => {
    const clean = paste.trim();
    if (!clean) { setSimpleStatus("Paste a sentence first."); return; }
    setSimpleLoading(true); setSimpleStatus("Simplifying…"); setSimple("");
    try {
      const source = COUNTRY_SOURCE_LANG[country] || "en";
      const out = source === siteLang ? clean : await freeTranslate(source, siteLang, clean.slice(0, 480));
      if (!out) throw new Error("busy");
      const dates = clean.match(/\b\d{1,2}[\/.-]\d{1,2}([\/.-]\d{2,4})?\b/g);
      setSimple(out + (dates ? `\n\nDate in the sentence: ${dates.join(", ")}` : ""));
      setSimpleStatus("Check dates and numbers with the school office.");
    } catch { setSimpleStatus("Translator is busy today. Try again later, or use the school words below."); }
    finally { setSimpleLoading(false); }
  };
  return (
    <SectionShell
      icon={<FileCheck2 size={28} aria-hidden="true" />}
      title="Form Help"
      intro="Understand school forms step by step. Choose your country first, so you only see fields and documents for that country, then prepare documents and copy a simple sentence to ask for help."
    >
      <div className="flex flex-wrap items-end gap-4">
        <CountryPicker country={country} siteLang={siteLang} onPick={pickCountry} />
        <label className="block w-full max-w-xl text-base font-semibold">
          Form type
          <select
            value={formType}
            onChange={(event) => setFormType(event.target.value as keyof typeof guides)}
            className="mt-2 min-h-12 w-full rounded-lg border border-input bg-card px-3 text-lg"
          >
            {Object.entries(guides).map(([value, item]) => (
              <option key={value} value={value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">
        Showing form help for <strong data-no-translate>{countryLabel}</strong>.{" "}
        {country === "IT"
          ? "Italian words like codice fiscale appear only because Italy is selected."
          : "Italy-only words and documents are hidden. This is a general checklist, not legal advice — the school office decides what it really needs."}
        {manual && (
          <>
            {" "}
            <button
              type="button"
              className="font-bold text-primary underline"
              onClick={followLanguageCountry}
            >
              Follow my language country again
            </button>
          </>
        )}
      </p>

      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-2">
        <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
          <h2 className="text-2xl font-bold">What the words mean</h2>
          <dl className="mt-5 space-y-4">
            {guide.fields.map(([word, meaning, keepOriginal]) => (
              <div key={word} className="border-b border-border pb-4 last:border-0">
                <dt
                  className="text-lg font-bold"
                  {...(keepOriginal ? { "data-no-translate": true, lang: country === "IT" ? "it" : "en" } : {})}
                >
                  {word}
                </dt>
                <dd className="mt-1 text-base leading-7 text-muted-foreground">{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="space-y-6">
          <CheckList key={`${country}-${formType}`} title="Documents to prepare" items={[...guide.documents]} />
          <section className="rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
            <h2 className="text-2xl font-bold">{guide.sentenceHeading}</h2>
            <p
              className="mt-4 text-lg leading-8"
              lang={guide.sentenceLang}
              dir={RTL_LANGS.has(guide.sentenceLang) ? "rtl" : "ltr"}
              data-no-translate
            >
              {guide.sentence}
            </p>
            <div className="mt-4">
              <CopyButton text={guide.sentence} label="Copy sentence" />
            </div>
            {guide.phrases && guide.phrases.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-bold">More phrases to copy</h3>
                <div className="mt-3 space-y-3">
                  {guide.phrases.map((phrase) => (
                    <div key={phrase} className="rounded-lg bg-secondary p-4">
                      <p className="text-base leading-7" lang={guide.sentenceLang} data-no-translate>{phrase}</p>
                      <div className="mt-2"><CopyButton text={phrase} label="Copy phrase" /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <ol className="mt-6 list-decimal space-y-2 pl-6 text-base leading-7">
              <li>Read the deadline first.</li>
              <li>Fill names and numbers slowly.</li>
              <li>Check every document is attached.</li>
              <li>Take a photo/copy before you send it.</li>
            </ol>
          </section>
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
        <h2 className="text-2xl font-bold">Paste a confusing form sentence</h2>
        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={3} placeholder="Paste one sentence from the form here…" className="mt-4 w-full rounded-lg border border-input bg-background p-4 text-lg leading-8" />
        <button type="button" disabled={simpleLoading} onClick={simplify} className="mt-4 min-h-12 rounded-lg bg-primary px-6 text-base font-bold text-primary-foreground disabled:opacity-50 help-primary-button">{simpleLoading ? "Simplifying…" : "Simplify / translate"}</button>
        {simpleStatus && <p className="mt-3 text-base font-semibold" role="status">{simpleStatus}</p>}
        {simple && (<div className="mt-4 rounded-lg bg-secondary p-4"><h3 className="text-lg font-bold">Simple meaning</h3><p className="mt-2 whitespace-pre-wrap text-lg leading-8" data-no-translate>{simple}</p><div className="mt-3"><CopyButton text={simple} label="Copy phrase" /></div></div>)}
      </section>
    </SectionShell>
  );
}

// School-word glossary: the SOURCE words follow the selected country, so a
// Punjabi/Pakistan user sees Urdu school words, not Italian ones. Italian
// words appear only when Italy is the selected country. The meaning is shown
// in the selected site language (English when source and site language match).
const COUNTRY_SOURCE_LANG: Record<string, string> = {
  IT: "it", PK: "ur", IN: "hi", ES: "es", FR: "fr", DE: "de", PT: "pt",
  BD: "bn", TR: "tr", UA: "uk", RO: "ro", PL: "pl", EG: "ar", SA: "ar",
  AE: "ar", QA: "ar", KW: "ar", IQ: "ar", MA: "ar", DZ: "ar", TN: "ar",
};

// [English meaning, simple English definition]
const GLOSSARY_CONCEPTS: Array<[string, string]> = [
  ["school notice", "A message from the school."],
  ["deadline", "The last day to send something."],
  ["homework", "School work to do at home."],
  ["test", "Questions to check what you learned."],
  ["oral test / teacher questions", "The teacher asks questions and you answer by speaking."],
  ["report card", "A paper or page with your school grades."],
  ["enrolment", "Signing up for the school."],
  ["school office", "The office that helps with school papers."],
  ["parents", "Mother, father or guardian."],
  ["absence", "A day not at school."],
  ["absence excuse note", "A note that explains why you were not at school."],
  ["scholarship", "Free money to help pay for school."],
  ["school textbooks", "Books used for school lessons."],
  ["school canteen / meals", "Food at school."],
  ["transport", "Bus, train or other travel to school."],
];

// Source words per language, in the same order as GLOSSARY_CONCEPTS.
const GLOSSARY_WORDS: Record<string, string[]> = {
  it: ["circolare", "scadenza", "compiti", "verifica", "interrogazione", "pagella", "iscrizione", "segreteria", "genitori", "assenza", "giustificazione", "borsa di studio", "libri di testo", "mensa", "trasporto"],
  ur: ["اسکول کا نوٹس", "آخری تاریخ", "گھر کا کام", "ٹیسٹ", "زبانی ٹیسٹ", "رزلٹ کارڈ", "داخلہ", "اسکول آفس", "والدین", "غیر حاضری", "غیر حاضری کی وضاحت", "اسکالرشپ", "درسی کتابیں", "اسکول کھانا", "ٹرانسپورٹ"],
  hi: ["विद्यालय सूचना", "अंतिम तिथि", "गृहकार्य", "परीक्षा", "मौखिक परीक्षा", "रिपोर्ट कार्ड", "दाखिला", "विद्यालय कार्यालय", "अभिभावक", "अनुपस्थिति", "अनुपस्थिति पत्र", "छात्रवृत्ति", "पाठ्यपुस्तकें", "विद्यालय कैंटीन", "परिवहन"],
  es: ["aviso escolar", "fecha límite", "tarea", "examen", "examen oral", "boletín de notas", "matrícula", "secretaría", "padres", "ausencia", "justificante de ausencia", "beca", "libros de texto", "comedor escolar", "transporte"],
  fr: ["avis de l'école", "date limite", "devoirs", "contrôle", "interrogation orale", "bulletin de notes", "inscription", "secrétariat", "parents", "absence", "justificatif d'absence", "bourse", "manuels scolaires", "cantine", "transport"],
  de: ["Schulmitteilung", "Frist", "Hausaufgaben", "Klassenarbeit", "mündliche Prüfung", "Zeugnis", "Anmeldung", "Schulbüro", "Eltern", "Abwesenheit", "Entschuldigung", "Stipendium", "Schulbücher", "Schulkantine", "Transport"],
  pt: ["aviso da escola", "prazo", "trabalho de casa", "teste", "prova oral", "boletim de notas", "matrícula", "secretaria", "pais", "falta", "justificativa de falta", "bolsa de estudo", "livros escolares", "cantina", "transporte"],
  bn: ["স্কুলের নোটিশ", "শেষ তারিখ", "বাড়ির কাজ", "পরীক্ষা", "মৌখিক পরীক্ষা", "রিপোর্ট কার্ড", "ভর্তি", "স্কুল অফিস", "অভিভাবক", "অনুপস্থিতি", "অনুপস্থিতির আবেদন", "বৃত্তি", "পাঠ্যবই", "স্কুল ক্যান্টিন", "পরিবহন"],
  tr: ["okul duyurusu", "son tarih", "ödev", "sınav", "sözlü sınav", "karne", "kayıt", "okul ofisi", "veliler", "devamsızlık", "devamsızlık dilekçesi", "burs", "ders kitapları", "okul kantini", "ulaşım"],
  uk: ["шкільне повідомлення", "крайній термін", "домашнє завдання", "контрольна робота", "усне опитування", "табель", "зарахування", "шкільний офіс", "батьки", "відсутність", "пояснювальна записка", "стипендія", "підручники", "шкільна їдальня", "транспорт"],
  ro: ["anunț școlar", "termen limită", "temă pentru acasă", "test", "ascultare orală", "carnet de note", "înscriere", "secretariat", "părinți", "absență", "motivare a absenței", "bursă", "manuale școlare", "cantină", "transport"],
  pl: ["ogłoszenie szkolne", "termin", "praca domowa", "sprawdzian", "odpowiedź ustna", "świadectwo", "zapis do szkoły", "sekretariat", "rodzice", "nieobecność", "usprawiedliwienie", "stypendium", "podręczniki", "stołówka szkolna", "transport"],
  ar: ["إشعار مدرسي", "الموعد النهائي", "الواجب المنزلي", "اختبار", "اختبار شفهي", "كشف الدرجات", "التسجيل", "مكتب المدرسة", "أولياء الأمور", "الغياب", "عذر الغياب", "منحة دراسية", "الكتب المدرسية", "مقصف المدرسة", "النقل"],
  // Built-in meanings for the other main languages too, so core glossary
  // words never depend on MyMemory (it once returned Punjabi "parents" as
  // "ਮਾਪੇtoggle child and parent tags").
  pa: ["ਸਕੂਲ ਨੋਟਿਸ", "ਆਖਰੀ ਤਾਰੀਖ", "ਘਰ ਦਾ ਕੰਮ", "ਟੈਸਟ", "ਮੌਖਿਕ ਟੈਸਟ / ਅਧਿਆਪਕ ਦੇ ਸਵਾਲ", "ਰਿਪੋਰਟ ਕਾਰਡ", "ਦਾਖਲਾ", "ਸਕੂਲ ਦਫਤਰ", "ਮਾਪੇ", "ਗੈਰ-ਹਾਜ਼ਰੀ", "ਗੈਰ-ਹਾਜ਼ਰੀ ਦਾ ਨੋਟ", "ਸਕਾਲਰਸ਼ਿਪ", "ਸਕੂਲ ਦੀਆਂ ਕਿਤਾਬਾਂ", "ਸਕੂਲ ਕੈਂਟੀਨ / ਖਾਣਾ", "ਆਵਾਜਾਈ"],
  "zh-CN": ["学校通知", "截止日期", "作业", "考试", "口试 / 老师提问", "成绩单", "入学报名", "学校办公室", "家长", "缺勤", "请假条", "奖学金", "教科书", "学校食堂 / 餐食", "交通"],
  ja: ["学校のお知らせ", "締め切り", "宿題", "テスト", "口頭テスト / 先生の質問", "成績表", "入学手続き", "学校事務室", "保護者", "欠席", "欠席届", "奨学金", "教科書", "学校食堂 / 給食", "交通"],
  ko: ["학교 공지", "마감일", "숙제", "시험", "구술 시험 / 선생님 질문", "성적표", "입학 등록", "학교 사무실", "학부모", "결석", "결석 사유서", "장학금", "교과서", "학교 식당 / 급식", "교통"],
  ru: ["школьное уведомление", "крайний срок", "домашнее задание", "контрольная работа", "устный опрос", "табель успеваемости", "зачисление", "школьный офис", "родители", "отсутствие", "объяснительная записка", "стипендия", "учебники", "школьная столовая", "транспорт"],
  nl: ["schoolbericht", "deadline", "huiswerk", "toets", "mondelinge toets / vragen van de leraar", "rapport", "inschrijving", "schoolkantoor", "ouders", "afwezigheid", "afwezigheidsbriefje", "beurs", "schoolboeken", "schoolkantine / maaltijden", "vervoer"],
};

const RTL_LANGS = new Set(["ur", "ar", "fa", "he", "ps", "sd", "dv", "ug", "yi"]);
function useSiteLanguage() {
  const [siteLang, setSiteLang] = useState(initialSiteLanguage);
  useEffect(() => {
    const onChange = (event: Event) => setSiteLang((event as CustomEvent<string>).detail || "en");
    const onStorage = () => { try { setSiteLang(localStorage.getItem("clearread-language") || "en"); } catch { /* ignore */ } };
    window.addEventListener("clearread-language", onChange);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener("clearread-language", onChange); window.removeEventListener("storage", onStorage); };
  }, []);
  return siteLang;
}

function splitForTranslation(text: string) {
  const parts = text.match(/[^.!?\n]+[.!?]?|\n+/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const part of parts) {
    if (current && (current + part).length > 240) {
      chunks.push(current.trim());
      current = part;
    } else {
      current += part;
    }
    while (current.length > 240) {
      chunks.push(current.slice(0, 240).trim());
      current = current.slice(240);
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

function LanguageHelp() {
  const siteLang = useSiteLanguage();
  const { country, pickCountry } = useSharedCountry(siteLang);
  const sourceLang = COUNTRY_SOURCE_LANG[country] || "en";
  const [text, setText] = useState("");
  const [source, setSource] = useState<string>(sourceLang);
  const [target, setTarget] = useState<string>(siteLang);
  const [glossaryMeanings, setGlossaryMeanings] = useState<Record<string, string>>({});
  // Translator defaults: from the selected country's language, to the
  // selected site language. Both selectors offer all languages.
  useEffect(() => { setSource(sourceLang); }, [sourceLang]);
  useEffect(() => { setTarget(siteLang); }, [siteLang]);

  const glossary = GLOSSARY_CONCEPTS.map(([english, definition], index) => ({
    word: GLOSSARY_WORDS[sourceLang]?.[index] || english,
    english,
    definition,
  }));
  // Meaning language: the site language, unless it is the same as the
  // source language — then English helps instead of repeating the word.
  const meaningLang = sourceLang === siteLang ? "en" : siteLang;

  useEffect(() => {
    let cancelled = false;
    if (meaningLang === "en") { setGlossaryMeanings({}); return; }
    // Built-in meanings first: main languages never hit MyMemory for the
    // glossary, so no artifact like "ਮਾਪੇtoggle child and parent tags".
    const builtIn = GLOSSARY_WORDS[meaningLang];
    if (builtIn) {
      const out: Record<string, string> = {};
      GLOSSARY_CONCEPTS.forEach(([english], i) => { if (builtIn[i]) out[english] = builtIn[i]; });
      setGlossaryMeanings(out);
      return;
    }
    const cacheKey = TRANSLATION_CACHE_KEY;
    try { localStorage.removeItem("clearread-ui-translations-v1"); } catch { /* ignore */ }
    let cache: Record<string, string> = {};
    try { cache = JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch { cache = {}; }
    const meanings = [...new Set(GLOSSARY_CONCEPTS.map(([english]) => english))];
    const out: Record<string, string> = {};
    meanings.forEach((m) => {
      const cached = cache[`${meaningLang}|${m}`];
      if (cached && !isBadTranslation(meaningLang, cached)) out[m] = cached;
      else if (cached) delete cache[`${meaningLang}|${m}`];
    });
    setGlossaryMeanings({ ...out });
    const missing = meanings.filter((m) => !out[m]);
    let index = 0;
    void Promise.all(Array.from({ length: 4 }, async () => {
      while (index < missing.length && !cancelled) {
        const meaning = missing[index++];
        try {
          const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(meaning)}&langpair=en|${encodeURIComponent(meaningLang)}`);
          const d = await r.json();
          const translated = d?.responseData?.translatedText;
          if (typeof translated === "string" && translated.trim() && !isBadTranslation(meaningLang, translated)) {
            out[meaning] = translated.trim();
            cache[`${meaningLang}|${meaning}`] = out[meaning];
            if (!cancelled) setGlossaryMeanings({ ...out });
          }
        } catch { /* English fallback */ }
      }
    })).then(() => { try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* ignore */ } });
    return () => { cancelled = true; };
  }, [meaningLang]);

  const meaningFor = (english: string, definition: string) =>
    meaningLang === "en"
      ? (sourceLang === "en" ? definition : english)
      : glossaryMeanings[english] || english;
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const foundWords = useMemo(() => {
    const lower = text.toLocaleLowerCase(sourceLang);
    return glossary.filter((entry) => lower.includes(entry.word.toLocaleLowerCase(sourceLang)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, sourceLang]);

  const translate = async () => {
    const clean = text.trim();
    if (!clean) {
      setStatus("Paste school text first.");
      return;
    }
    setLoading(true);
    setStatus("Translating…");
    setResult("");
    try {
      const translated: string[] = [];
      for (const chunk of splitForTranslation(clean)) {
        // Chrome local first, then cached MyMemory, then Mozhi, phrasebook local,
        // so one daily limit does not kill the whole translation.
        const translatedText = await freeTranslate(source, target, chunk);
        if (!translatedText) throw new Error("Translator busy");
        translated.push(translatedText);
      }
      setResult(translated.join(" "));
      setStatus("Done. Check important dates and numbers with the school office.");
    } catch {
      setStatus(
        "Translator is busy today. Try again later, or use the school words below.",
      );
    } finally {
      setLoading(false);
    }
  };

  const sourceLabel = LANGUAGE_OPTIONS.find((option) => option.code === sourceLang)?.label || sourceLang;

  return (
    <SectionShell
      icon={<Languages size={28} aria-hidden="true" />}
      title="Language Help"
      intro="Choose your country, paste school text and translate it into your selected language. School words follow your country — Italian words appear only if you choose Italy. Translation uses free translator services only when you press Translate."
    >
      <div className="flex flex-wrap items-end gap-4">
        <CountryPicker country={country} siteLang={siteLang} onPick={pickCountry} />
        <SamplePill onClick={() => { setText("La scuola è chiusa lunedì. Porta il modulo firmato entro venerdì."); setSource("it"); setTarget(siteLang === "it" ? "en" : siteLang); }} />
      </div>
      <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">
        Showing school words for <strong data-no-translate>{countryLabelFor(country, siteLang)}</strong>{" "}
        in <strong data-no-translate>{sourceLabel}</strong>. This country is shared with Form Help.
      </p>
      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-2">
        <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
          <label className="block text-base font-semibold" htmlFor="school-text">
            School text
          </label>
          <textarea
            id="school-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={9}
            placeholder="Paste school text here…"
            lang={source}
            dir={RTL_LANGS.has(source) ? "rtl" : "ltr"}
            className="mt-2 w-full rounded-lg border border-input bg-background p-4 text-lg leading-8"
          />
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="text-base font-semibold">
              Translate from
              <select
                data-no-translate
                aria-label="Translate from language"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                className="mt-2 block min-h-12 max-w-full rounded-lg border border-input bg-background px-3 text-lg"
              >
                {LANGUAGE_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="text-base font-semibold">
              Translate to
              <select
                data-no-translate
                aria-label="Translate to language"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                className="mt-2 block min-h-12 max-w-full rounded-lg border border-input bg-background px-3 text-lg"
              >
                {LANGUAGE_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>{option.label}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={loading}
              onClick={translate}
              className="min-h-12 rounded-lg bg-primary px-6 text-base font-bold text-primary-foreground disabled:opacity-50 help-primary-button"
            >
              {loading ? "Translating…" : "Translate"}
            </button>
          </div>
          <TranslatePrivacyBadge />
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Privacy: in Chrome, translation runs on this device. Only if local translation is
            not available is your text sent online (MyMemory, then Mozhi) after you press
            Translate. Do not paste passwords or private documents.
          </p>
          {status && <p className="mt-3 text-base font-semibold" role="status">{status}</p>}
        </section>

        <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-7 help-card" aria-live="polite">
          <h2 className="text-2xl font-bold">Translation</h2>
          {loading ? (
            <div className="mt-4 min-h-40 space-y-3" aria-label="Translating…">
              <div className="h-5 w-11/12 animate-pulse rounded bg-secondary" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-secondary" />
              <div className="h-5 w-3/5 animate-pulse rounded bg-secondary" />
              <p className="text-base font-semibold text-muted-foreground">Translating…</p>
            </div>
          ) : (
          <p
            className="mt-4 min-h-40 whitespace-pre-wrap text-lg leading-9"
            lang={target}
            dir={RTL_LANGS.has(target) ? "rtl" : "ltr"}
            {...(result ? { "data-no-translate": true } : {})}
          >
            {result || "Your translation will appear here."}
          </p>
          )}
          {(
            <div className="flex flex-wrap gap-3">
              <CopyButton text={result} label="Copy translation" disabled={!result || loading} />
              <button type="button"
                disabled={!result || loading}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-input bg-background px-4 text-sm font-bold hover:bg-secondary disabled:opacity-50"
                onClick={() => {
                  try {
                    window.speechSynthesis.cancel();
                    const utterance = new SpeechSynthesisUtterance(result);
                    utterance.lang = target;
                    window.speechSynthesis.speak(utterance);
                  } catch { /* browser TTS unavailable */ }
                }}>
                Listen
              </button>
            </div>
          )}
          {foundWords.length > 0 && (
            <div className="mt-7 border-t border-border pt-5">
              <h3 className="text-xl font-bold">School words found</h3>
              <ul className="mt-3 space-y-2 text-base leading-7">
                {foundWords.map((entry) => (
                  <li key={entry.english}>
                    <strong data-no-translate lang={sourceLang} dir={RTL_LANGS.has(sourceLang) ? "rtl" : "ltr"}>{entry.word}</strong> = <span data-no-translate lang={meaningLang} dir={RTL_LANGS.has(meaningLang) ? "rtl" : "ltr"}>{meaningFor(entry.english, entry.definition)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
        <h2 className="text-2xl font-bold">School-word glossary</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {glossary.map((entry) => (
            <div key={entry.english} className="rounded-lg bg-secondary p-4 text-base leading-7">
              <strong data-no-translate lang={sourceLang} dir={RTL_LANGS.has(sourceLang) ? "rtl" : "ltr"}>{entry.word}</strong>
              <br />
              <span data-no-translate lang={meaningLang} dir={RTL_LANGS.has(meaningLang) ? "rtl" : "ltr"}>{meaningFor(entry.english, entry.definition)}</span>
            </div>
          ))}
        </div>
      </section>
    </SectionShell>
  );
}

function GradePlan() {
  const profile = useStudentProfile();
  const [scale, setScale] = useState<GradeScale>(() => readStudentProfile().gradeScale);
  const [grades, setGrades] = useState(() => (scale === 100 ? "60, 70, 55, 80" : scale === 4 ? "2.5, 3.0, 2.0, 3.5" : "6, 7, 5, 8"));
  const [target, setTarget] = useState(() => (scale === 100 ? "70" : scale === 4 ? "2.8" : "7"));
  const [futureCount, setFutureCount] = useState("2");
  const max = scale;
  const example = scale === 10 ? "6, 7, 5, 8" : scale === 100 ? "60, 70, 55, 80" : "2.5, 3.0, 2.0, 3.5";
  const switchScale = (next: GradeScale) => {
    updateStudentProfile({ gradeScale: next });
    if (next === scale) return;
    const convert = (v: number) => Math.round((v / scale) * next * 100) / 100;
    const values = (grades.match(/\d+(?:[.,]\d+)?/g) ?? []).map((v) => convert(Number(v.replace(",", "."))));
    if (values.length) setGrades(values.join(", "));
    const t = Number(target.replace(",", "."));
    if (Number.isFinite(t) && t > 0) setTarget(String(convert(t)));
    setScale(next);
  };
  const result = useMemo(() => {
    const values = (grades.match(/\d+(?:[.,]\d+)?/g) ?? [])
      .map((value) => Number(value.replace(",", ".")))
      .filter((value) => Number.isFinite(value) && value >= 0 && value <= max);
    const future = Math.max(1, Math.round(numberValue(futureCount)));
    const targetValue = Math.min(max, numberValue(target));
    const sum = values.reduce((total, value) => total + value, 0);
    const average = values.length ? sum / values.length : 0;
    const neededAverage = values.length
      ? (targetValue * (values.length + future) - sum) / future
      : targetValue;
    return { values, average, neededAverage, future, targetValue };
  }, [futureCount, grades, target, max]);
  useEffect(() => {
    if (result.values.length && (profile.gradeAverage !== result.average || profile.gradeTarget !== result.targetValue)) {
      updateStudentProfile({ gradeAverage: result.average, gradeTarget: result.targetValue });
    }
  }, [result.average, result.targetValue, result.values.length]);
  const gradePresets: Array<[string, string, string, string]> = scale === 100
    ? [["steady","Steady student","65, 70, 72, 68","75","2"],["catching","Catching up","45, 52, 58, 60","65","3"],["top","Top target","82, 88, 85, 90","90","2"]]
    : scale === 4
      ? [["steady","Steady student","2.6, 2.8, 2.9, 2.7","3.0","2"],["catching","Catching up","1.8, 2.1, 2.3, 2.4","2.6","3"],["top","Top target","3.3, 3.5, 3.4, 3.6","3.6","2"]]
      : [["steady","Steady student","6, 7, 7, 6","7","2"],["catching","Catching up","4, 5, 6, 6","6.5","3"],["top","Top target","8, 9, 8, 9","9","2"]];
  const message =
    result.values.length === 0
      ? `Write your grades first, for example: ${example}.`
      : result.neededAverage <= 0
        ? "You already reached the target average. Keep your grades steady."
        : result.neededAverage > max
          ? `This target is not possible with only ${result.future} more grade(s), because you would need ${result.neededAverage.toFixed(2)} average and the maximum is ${max}. Add more future grades or choose a closer target.`
          : `You need about ${result.neededAverage.toFixed(2)} average in the next ${result.future} grade(s).`;
  return (
    <SectionShell
      icon={<GraduationCap size={28} aria-hidden="true" />}
      title="Grade Plan"
      intro="Use your school grades. Pick your scale: 0–10, 0–100%, or 4.0 GPA. See your average now and what grade you need next."
    >
      <div className="mb-6 flex flex-wrap items-center gap-3" role="group" aria-label="Grading scale">
        <span className="text-base font-bold">Grading scale</span>
        <SamplePill onClick={() => { setGrades(example); setTarget(scale === 100 ? "70" : scale === 4 ? "2.8" : "7"); setFutureCount("2"); }} />
        {([10, 100, 4] as const).map((value) => (
          <button key={value} type="button" aria-pressed={scale === value} onClick={() => switchScale(value)}
            className={`min-h-11 rounded-full border px-5 text-base font-bold ${scale === value ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}>
            {value === 10 ? "0–10" : value === 100 ? "0–100%" : "4.0 GPA"}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-3" role="group" aria-label="Grade presets">
        <span className="text-base font-bold">Start with a student like you</span>
        {gradePresets.map(([id, label, g, t, f]) => (
          <button key={id} type="button" onClick={() => { setGrades(g); setTarget(t); setFutureCount(f); }}
            className="min-h-11 rounded-full border border-input bg-card px-5 text-base font-bold hover:bg-accent">
            {label}
          </button>
        ))}
      </div>
      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
          <label className="block text-base font-semibold" htmlFor="grades">Your grades</label>
          <input id="grades" value={grades} onChange={(event) => setGrades(event.target.value)} placeholder={example}
            className="mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg" />
          <div className="mt-5 grid items-end gap-5 sm:grid-cols-2">
            <Field label="Target average" value={target} onChange={setTarget} min="0" step="0.1" />
            <Field label="Future grades count" value={futureCount} onChange={setFutureCount} min="1" step="1" />
          </div>
        </section>
        <section className="flex h-full flex-col rounded-xl border border-primary/30 bg-accent p-5 sm:p-7 help-card" aria-live="polite">
          <h2 className="text-2xl font-bold">Your plan</h2>
          <p className="mt-5 text-lg leading-8">
            Grades counted: <strong>{result.values.length}</strong><br />
            Average now: <strong>{result.values.length ? result.average.toFixed(2) : "—"}</strong><br />
            Target: <strong>{result.targetValue.toFixed(2)}</strong>
          </p>
          <p className="mt-5 text-xl font-bold leading-9">{message}</p>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Simple study plan: fix the weakest topic first, do 25 minutes, rest 5 minutes, then
            test yourself with 5 questions.
          </p>
        </section>
      </div>
    </SectionShell>
  );
}

function LocalHelp() {
  const siteLang = useSiteLanguage();
  const profile = useStudentProfile();
  const [city, setCity] = useState("");
  const [need, setNeed] = useState(() => readStudentProfile().localNeed || "free school books");
  useEffect(() => { if (profile.localNeed) setNeed(profile.localNeed); }, [profile.localNeed]);
  const placeFallback: Record<string, string> = { it: "la tua città", es: "tu ciudad", ur: "آپ کا شہر" };
  const place = city.trim() || placeFallback[siteLang] || "your city";
  const q = (extra: string) => `https://www.google.com/search?q=${encodeURIComponent(`${need} ${place} ${extra}`)}`;
  const officialLinks: Array<[string, string]> = [
    ["Official city / municipality", q("official municipality comune city government site:.gov OR site:.it OR official")],
    ["Public library system", q("public library official")],
    ["School / school district", q("school district official student help")],
    ["Government student help", q("government student benefits official site:.gov")],
  ];
  const needLabels: Record<string, Record<string, string>> = {
    it: { "free school books": "libri scolastici gratuiti", "free study place library": "un posto gratuito per studiare / biblioteca", "school meals help": "aiuto per la mensa scolastica", "student transport discount": "sconto sul trasporto per studenti", "scholarship student help": "borsa di studio / aiuto per studenti" },
    es: { "free school books": "libros escolares gratis", "free study place library": "un lugar gratis para estudiar / biblioteca", "school meals help": "ayuda con el comedor escolar", "student transport discount": "descuento de transporte para estudiantes", "scholarship student help": "beca / ayuda para estudiantes" },
    ur: { "free school books": "مفت اسکول کتابیں", "free study place library": "مطالعے کے لیے مفت جگہ / لائبریری", "school meals help": "اسکول کھانے میں مدد", "student transport discount": "طلبہ کے لیے ٹرانسپورٹ رعایت", "scholarship student help": "اسکالرشپ / طلبہ کی مدد" },
  };
  const needText = needLabels[siteLang]?.[need] || need;
  const emailTemplates: Record<string, string> = {
    it: `Buongiorno,\n\nSono uno studente a ${place}. Ho bisogno di aiuto per: ${needText}.\nPotete dirmi se c'è un aiuto gratuito per studenti, quali documenti servono e qual è la scadenza?\n\nGrazie mille.\n[Il tuo nome] [La tua scuola]`,
    es: `Hola,\n\nSoy un estudiante en ${place}. Necesito ayuda con: ${needText}.\n¿Pueden decirme si hay ayuda gratuita para estudiantes, qué documentos necesito y cuál es la fecha límite?\n\nMuchas gracias.\n[Tu nombre] [Tu escuela]`,
    ur: `السلام علیکم،\n\nمیں ${place} میں ایک طالب علم ہوں۔ مجھے اس میں مدد چاہیے: ${needText}۔\nکیا آپ بتا سکتے ہیں کہ طلبہ کے لیے مفت مدد ہے، کون سے دستاویزات چاہیے اور آخری تاریخ کیا ہے؟\n\nبہت شکریہ۔\n[آپ کا نام] [آپ کا اسکول]`,
  };
  const email = emailTemplates[siteLang] || `Hello,\n\nI am a student in ${place}. I need help with: ${needText}.\nCan you please tell me if there is free help for students, which documents I need, and the deadline?\n\nThank you very much.\n[Your name] [Your school]`;
  const questionTemplates: Record<string, string[]> = {
    it: ["Buongiorno, ci sono libri gratuiti o usati per studenti?", "Buongiorno, dove posso studiare gratis dopo la scuola?", "Buongiorno, c'è aiuto per mensa, trasporto o materiale scolastico?", "Buongiorno, quali documenti servono e qual è la scadenza?"],
    es: ["Hola, ¿hay libros gratis o usados para estudiantes?", "Hola, ¿dónde puedo estudiar gratis después de la escuela?", "Hola, ¿hay ayuda para comedor, transporte o materiales escolares?", "Hola, ¿qué documentos necesito y cuál es la fecha límite?"],
    ur: ["السلام علیکم، کیا طلبہ کے لیے مفت یا پرانی کتابیں ہیں؟", "السلام علیکم، اسکول کے بعد میں مفت کہاں مطالعہ کر سکتا ہوں؟", "السلام علیکم، کیا اسکول کھانے، ٹرانسپورٹ یا اسکول سامان میں مدد ہے؟", "السلام علیکم، کون سے دستاویزات چاہیے اور آخری تاریخ کیا ہے؟"],
  };
  const questions = questionTemplates[siteLang] || [
    "Hello, are there free or used books for students?",
    "Hello, where can I study for free after school?",
    "Hello, is there help for school meals, transport or school materials?",
    "Hello, which documents do I need and what is the deadline?",
  ];
  return (
    <SectionShell
      icon={<MapPin size={28} aria-hidden="true" />}
      title="Local Help"
      intro="Find real help near your school without fake listings. ClearStudent makes a safe search and gives you questions to ask the school office, library or Comune."
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
          <h2 className="text-2xl font-bold">Search near you</h2>
          <label className="mt-5 block text-base font-semibold">
            What do you need?
            <select value={need} onChange={(event) => { setNeed(event.target.value); updateStudentProfile({ localNeed: event.target.value }); }}
              className="mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg">
              <option value="free school books">Free school books</option>
              <option value="free study place library">Free study place / library</option>
              <option value="school meals help">School meals help</option>
              <option value="student transport discount">Transport discount</option>
              <option value="scholarship student help">Scholarship / Comune help</option>
            </select>
          </label>
          <label className="mt-5 block text-base font-semibold">
            City or school area
            <input value={city} onChange={(event) => setCity(event.target.value)}
              placeholder="Example: Boston / Toronto / Milan"
              className="mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg" />
          </label>
          <h3 className="mt-6 text-lg font-bold">Official search links</h3>
          <p className="mt-2 text-base leading-7 text-muted-foreground">
            Safe and verified, no fake listings: these searches look only for official city, library, school and government pages. Always check the official page before you go or pay.
          </p>
          <div className="mt-4 grid gap-3">
            {officialLinks.map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer"
                className="inline-flex min-h-12 items-center rounded-lg border border-primary px-5 text-base font-bold text-primary hover:bg-accent">
                {label} →
              </a>
            ))}
          </div>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Check the official school, library or Comune page before you go. Do not pay a random
            website for “free” help.
          </p>
        </section>
        <section className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
          <h2 className="text-2xl font-bold">Places to ask</h2>
          <ul className="mt-4 space-y-3 text-base leading-7">
            {["School office (segreteria)", "School library and public library", "Comune social services / education office", "Teacher or school counsellor", "Local charity or community centre"].map((place) => (
              <li key={place} className="flex items-start gap-3"><span aria-hidden="true" className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-primary" />{place}</li>
            ))}
          </ul>
          <div className="mt-auto pt-8">
            <h3 className="text-xl font-bold">Email template to copy</h3>
            <p className="mt-3 whitespace-pre-wrap rounded-lg bg-secondary p-4 text-base leading-7" data-no-translate lang={siteLang} dir={RTL_LANGS.has(siteLang) ? "rtl" : "ltr"}>{email}</p>
            <div className="mt-3"><CopyButton text={email} label="Copy email" /></div>
          </div>
        </section>
      </div>
      <section className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-7 help-card">
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <BookOpenText aria-hidden="true" /> Questions to copy
            </h2>
            <div className="mt-5 grid items-stretch gap-4 md:grid-cols-2">
              {questions.map((question) => (
                <div key={question} className="rounded-lg bg-secondary p-4">
                  <p className="text-base leading-7" data-no-translate lang={siteLang} dir={RTL_LANGS.has(siteLang) ? "rtl" : "ltr"}>{question}</p>
                  <div className="mt-3"><CopyButton text={question} label="Copy question" /></div>
                </div>
              ))}
            </div>
      </section>
    </SectionShell>
  );
}

export function StudentHelpSection({ section, onNavigate }: { section: Exclude<StudentSection, "read">; onNavigate?: (section: StudentSection) => void }) {
  if (section === "money") return <MoneyPlan onNavigate={onNavigate} />;
  if (section === "form") return <FormHelp />;
  if (section === "language") return <LanguageHelp />;
  if (section === "grade") return <GradePlan />;
  return <LocalHelp />;
}
