import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGUAGE_OPTIONS } from "./LanguageSetting";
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

export const STUDENT_SECTIONS: Array<{ id: StudentSection; label: string }> = [
  { id: "read", label: "Read" },
  { id: "money", label: "Money Plan" },
  { id: "form", label: "Form Help" },
  { id: "language", label: "Language Help" },
  { id: "grade", label: "Grade Plan" },
  { id: "local", label: "Local Help" },
];

const money = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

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
      <span className="mt-2 flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg text-foreground"
        />
        {suffix && <span className="shrink-0 text-sm text-muted-foreground">{suffix}</span>}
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
  const [college, setCollege] = useState("174066");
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
      const person: Record<string, string | number> = {
        college: /^\d+$/.test(college.trim()) ? Number(college.trim()) : college.trim(),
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
          ? "GradBuddy took too long. Your local Money Plan above still works — try again in a minute."
          : caught instanceof Error
            ? `${caught.message} Your local Money Plan above still works.`
            : "GradBuddy could not be reached. Your local Money Plan above still works.",
      );
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }

  return (
    <section
      className="mt-6 rounded-xl border border-primary/40 bg-card p-5 sm:p-7"
      aria-label="GradBuddy student loan plan"
    >
      <h2 className="flex items-center gap-2 text-2xl font-bold">
        <GraduationCap aria-hidden="true" /> Real GradBuddy plan (US colleges)
      </h2>
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        For a US college, GradBuddy estimates costs, grants and loans, then makes a full plan.
        The example below is ready — press the button, or change it to your college and major.
      </p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <TextField
          label="College name or ID"
          value={college}
          onChange={setCollege}
          placeholder="174066"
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
        including family income, go to GradBuddy to make the plan. ClearRead does not store them.
        GradBuddy says family income is used only to estimate grants and is not kept in the plan
        link or logs.
      </p>
      <button
        type="button"
        onClick={getPlan}
        disabled={loading || !college.trim() || !major.trim() || !state.trim()}
        className="mt-5 min-h-12 rounded-lg bg-primary px-6 text-lg font-bold text-primary-foreground disabled:opacity-50"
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
        <div className="mt-6 rounded-xl border border-primary/30 bg-accent p-5 sm:p-7" aria-live="polite">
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
              className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-primary px-6 text-lg font-bold text-primary-foreground"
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
    <section className="rounded-xl border border-border bg-card p-5">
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

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-input bg-background px-4 text-sm font-bold hover:bg-secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      <ClipboardCopy size={16} aria-hidden="true" />
      {copied ? "Copied" : label}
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
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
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

function MoneyPlan() {
  const [years, setYears] = useState("3");
  const [tuition, setTuition] = useState("1500");
  const [living, setLiving] = useState("4500");
  const [grants, setGrants] = useState("1000");
  const [family, setFamily] = useState("2000");
  const [loan, setLoan] = useState("5000");
  const [interest, setInterest] = useState("4");
  const [loanYears, setLoanYears] = useState("5");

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
        : `Not covered yet: you still need ${money.format(result.gapAfterLoan)}. Look for more grants, cheaper living costs, part-time work, or a smaller-cost school.`;

  return (
    <SectionShell
      icon={<WalletCards size={28} aria-hidden="true" />}
      title="Money Plan"
      intro="See the full school cost in simple numbers. This includes free help and scholarships, so you do not plan a loan before checking free money first."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7" aria-label="Education cost inputs">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <Calculator aria-hidden="true" /> Your numbers
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Years of study" value={years} onChange={setYears} suffix="years" min="1" step="1" />
            <Field label="Tuition and fees each year" value={tuition} onChange={setTuition} suffix="€ / year" />
            <Field label="Living, books and transport each year" value={living} onChange={setLiving} suffix="€ / year" />
            <Field label="Grants and scholarships each year" value={grants} onChange={setGrants} suffix="€ / year" />
            <Field label="Family can pay each year" value={family} onChange={setFamily} suffix="€ / year" />
            <Field label="Loan you may take" value={loan} onChange={setLoan} suffix="€ total" />
            <Field label="Loan interest" value={interest} onChange={setInterest} suffix="% / year" />
            <Field label="Years to repay loan" value={loanYears} onChange={setLoanYears} suffix="years" min="1" step="1" />
          </div>
          <p className="mt-6 rounded-lg bg-secondary p-4 text-base leading-7">
            <strong>Two ways:</strong> this calculator works locally for any school and any
            country. Below it, the real GradBuddy Plan API makes a US-college loan plan. No API
            key and no payment are needed.
          </p>
        </section>

        <section className="rounded-xl border border-primary/30 bg-accent p-5 sm:p-7" aria-live="polite">
          <h2 className="text-2xl font-bold">Simple result</h2>
          <dl className="mt-6 space-y-5 text-lg">
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Total cost</dt>
              <dd className="text-2xl font-bold">{money.format(result.totalCost)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Grants + family</dt>
              <dd className="text-2xl font-bold">{money.format(result.freeAndFamily)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Money still needed</dt>
              <dd className="text-2xl font-bold">{money.format(result.stillNeeded)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <dt>Loan monthly payment</dt>
              <dd className="text-2xl font-bold">{money.format(result.monthlyPayment)}</dd>
            </div>
          </dl>
          <p className="mt-6 text-lg font-semibold leading-8">{verdict}</p>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Estimate only. Always read the real loan contract and ask an adult or school office
            before signing.
          </p>
        </section>
      </div>

      <GradBuddyPlan />

      <div className="mt-6 grid gap-6 md:grid-cols-2">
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
            "Do not sign under pressure. Take the paper home and read it in ClearRead.",
          ]}
        />
      </div>
    </SectionShell>
  );
}

const FORM_GUIDES = {
  school: {
    label: "School enrolment / school office form",
    fields: [
      ["Nome e cognome", "Student first name and family name."],
      ["Codice fiscale", "Italian tax code. Copy it exactly from the card/document."],
      ["Residenza", "Home address where the student officially lives."],
      ["Genitore / Tutore", "Parent or legal guardian who signs."],
      ["Firma", "Signature. A parent/guardian signs if the student is under 18."],
    ],
    documents: ["Student ID or passport", "Codice fiscale", "Parent/guardian ID", "Proof of address if asked", "Previous school report if asked"],
    sentence: "Buongiorno, può aiutarmi a compilare questo modulo? Non capisco questa parte.",
  },
  grant: {
    label: "Scholarship / free help form",
    fields: [
      ["ISEE", "Family income document used for many discounts and grants in Italy."],
      ["Scadenza", "Deadline. Send the form before this date."],
      ["Allegati", "Extra documents you must attach."],
      ["IBAN", "Bank account code for payment. Check every number slowly."],
      ["Autocertificazione", "A signed statement that your information is true."],
    ],
    documents: ["ISEE document", "Student ID and codice fiscale", "School enrolment proof", "Grades/report if asked", "Bank IBAN if payment is by bank"],
    sentence: "Buongiorno, vorrei sapere quali documenti servono per la borsa di studio e qual è la scadenza.",
  },
  absence: {
    label: "Absence / late arrival note",
    fields: [
      ["Data", "The day of absence or late arrival."],
      ["Motivo", "Short true reason, for example illness or family reason."],
      ["Certificato medico", "Doctor certificate, only if the school asks for it."],
      ["Firma del genitore", "Parent/guardian signature."],
    ],
    documents: ["Signed note", "Doctor certificate if asked", "Student school diary/register if your school uses one"],
    sentence: "Buongiorno, mio figlio/mia figlia è stato/a assente per motivi di salute. Grazie.",
  },
} as const;

function FormHelp() {
  const [formType, setFormType] = useState<keyof typeof FORM_GUIDES>("school");
  const guide = FORM_GUIDES[formType];
  return (
    <SectionShell
      icon={<FileCheck2 size={28} aria-hidden="true" />}
      title="Form Help"
      intro="Understand school forms step by step. Choose the form type, prepare documents, then copy a simple sentence to ask for help."
    >
      <label className="block max-w-xl text-base font-semibold">
        Form type
        <select
          value={formType}
          onChange={(event) => setFormType(event.target.value as keyof typeof FORM_GUIDES)}
          className="mt-2 min-h-12 w-full rounded-lg border border-input bg-card px-3 text-lg"
        >
          {Object.entries(FORM_GUIDES).map(([value, item]) => (
            <option key={value} value={value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <h2 className="text-2xl font-bold">What the words mean</h2>
          <dl className="mt-5 space-y-4">
            {guide.fields.map(([word, meaning]) => (
              <div key={word} className="border-b border-border pb-4 last:border-0">
                <dt className="text-lg font-bold" data-no-translate lang="it">{word}</dt>
                <dd className="mt-1 text-base leading-7 text-muted-foreground">{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="space-y-6">
          <CheckList title="Documents to prepare" items={[...guide.documents]} />
          <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
            <h2 className="text-2xl font-bold">Copy this Italian sentence</h2>
            <p className="mt-4 text-lg leading-8" lang="it" data-no-translate>{guide.sentence}</p>
            <div className="mt-4">
              <CopyButton text={guide.sentence} label="Copy sentence" />
            </div>
            <ol className="mt-6 list-decimal space-y-2 pl-6 text-base leading-7">
              <li>Read the deadline first.</li>
              <li>Fill names and numbers slowly.</li>
              <li>Check every document is attached.</li>
              <li>Take a photo/copy before you send it.</li>
            </ol>
          </section>
        </div>
      </div>
    </SectionShell>
  );
}

const GLOSSARY: Array<[string, string, string]> = [
  ["circolare", "school notice", "اسکول کا نوٹس"],
  ["scadenza", "deadline", "آخری تاریخ"],
  ["compiti", "homework", "گھر کا کام"],
  ["verifica", "test", "ٹیسٹ"],
  ["interrogazione", "oral test / teacher questions", "زبانی ٹیسٹ"],
  ["pagella", "report card", "رزلٹ کارڈ"],
  ["iscrizione", "enrolment", "داخلہ"],
  ["segreteria", "school office", "اسکول آفس"],
  ["genitori", "parents", "والدین"],
  ["assenza", "absence", "غیر حاضری"],
  ["giustificazione", "absence excuse note", "غیر حاضری کی وضاحت"],
  ["borsa di studio", "scholarship", "اسکالرشپ"],
  ["libri di testo", "school textbooks", "درسی کتابیں"],
  ["mensa", "school canteen / meals", "اسکول کھانا"],
  ["trasporto", "transport", "ٹرانسپورٹ"],
];


const RTL_LANGS = new Set(["ur", "ar", "fa", "he", "ps", "sd", "dv", "ug", "yi"]);
function useSiteLanguage() {
  const [siteLang, setSiteLang] = useState(() => {
    try { return localStorage.getItem("clearread-language") || "en"; } catch { return "en"; }
  });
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
    if (current && (current + part).length > 400) {
      chunks.push(current.trim());
      current = part;
    } else {
      current += part;
    }
    while (current.length > 400) {
      chunks.push(current.slice(0, 400).trim());
      current = current.slice(400);
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

function LanguageHelp() {
  const siteLang = useSiteLanguage();
  const [text, setText] = useState("");
  const [target, setTarget] = useState<string>(siteLang);
  const [glossaryMeanings, setGlossaryMeanings] = useState<Record<string, string>>({});
  useEffect(() => { setTarget(siteLang); }, [siteLang]);
  useEffect(() => {
    let cancelled = false;
    if (siteLang === "en") { setGlossaryMeanings({}); return; }
    const cacheKey = "clearread-ui-translations-v1";
    let cache: Record<string, string> = {};
    try { cache = JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch { cache = {}; }
    const meanings = [...new Set(GLOSSARY.map(([, english]) => english))];
    const out: Record<string, string> = {};
    meanings.forEach((m) => { if (cache[`${siteLang}|${m}`]) out[m] = cache[`${siteLang}|${m}`]; });
    setGlossaryMeanings({ ...out });
    const missing = meanings.filter((m) => !out[m]);
    let index = 0;
    void Promise.all(Array.from({ length: 4 }, async () => {
      while (index < missing.length && !cancelled) {
        const meaning = missing[index++];
        try {
          const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(meaning)}&langpair=en|${encodeURIComponent(siteLang)}`);
          const d = await r.json();
          const translated = d?.responseData?.translatedText;
          if (typeof translated === "string" && translated.trim() && !/INVALID|MYMEMORY WARNING/i.test(translated)) {
            out[meaning] = translated.trim();
            cache[`${siteLang}|${meaning}`] = out[meaning];
            if (!cancelled) setGlossaryMeanings({ ...out });
          }
        } catch { /* English fallback */ }
      }
    })).then(() => { try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* ignore */ } });
    return () => { cancelled = true; };
  }, [siteLang]);
  const meaningFor = (english: string) => (siteLang === "en" ? english : glossaryMeanings[english] || english);
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const foundWords = useMemo(() => {
    const lower = text.toLocaleLowerCase("it");
    return GLOSSARY.filter(([italian]) => lower.includes(italian));
  }, [text]);

  const translate = async () => {
    const clean = text.trim();
    if (!clean) {
      setStatus("Paste Italian school text first.");
      return;
    }
    setLoading(true);
    setStatus("Translating…");
    setResult("");
    try {
      const translated: string[] = [];
      for (const chunk of splitForTranslation(clean)) {
        const params = new URLSearchParams({ q: chunk, langpair: `it|${target}` });
        const response = await fetch(`https://api.mymemory.translated.net/get?${params.toString()}`);
        if (!response.ok) throw new Error("Translator did not answer");
        const data = (await response.json()) as {
          responseData?: { translatedText?: string };
          responseStatus?: number | string;
        };
        const translatedText = data.responseData?.translatedText;
        if (!translatedText || Number(data.responseStatus) >= 400) {
          throw new Error("Translator limit or error");
        }
        translated.push(translatedText);
      }
      setResult(translated.join(" "));
      setStatus("Done. Check important dates and numbers with the school office.");
    } catch {
      setStatus(
        "Free translator could not answer or reached its daily limit. Use the school-word list below, or open the text in another translator.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SectionShell
      icon={<Languages size={28} aria-hidden="true" />}
      title="Language Help"
      intro="Paste Italian school text and translate it into your selected language. Translation uses the free MyMemory API only when you press Translate."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <label className="block text-base font-semibold" htmlFor="italian-text">
            Italian school text
          </label>
          <textarea
            id="italian-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={9}
            placeholder="Paste school text here…"
            className="mt-2 w-full rounded-lg border border-input bg-background p-4 text-lg leading-8"
          />
          <div className="mt-4 flex flex-wrap items-end gap-3">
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
              className="min-h-12 rounded-lg bg-primary px-6 text-base font-bold text-primary-foreground disabled:opacity-50"
            >
              {loading ? "Translating…" : "Translate"}
            </button>
          </div>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Privacy: your pasted text is sent to MyMemory only after you press Translate. Do not
            paste passwords or private documents. Free use has a daily limit.
          </p>
          {status && <p className="mt-3 text-base font-semibold" role="status">{status}</p>}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 sm:p-7" aria-live="polite">
          <h2 className="text-2xl font-bold">Translation</h2>
          <p
            className="mt-4 min-h-40 whitespace-pre-wrap text-lg leading-9"
            lang={target}
            dir={RTL_LANGS.has(target) ? "rtl" : "ltr"}
            {...(result ? { "data-no-translate": true } : {})}
          >
            {result || "Your translation will appear here."}
          </p>
          {result && <CopyButton text={result} label="Copy translation" />}
          {foundWords.length > 0 && (
            <div className="mt-7 border-t border-border pt-5">
              <h3 className="text-xl font-bold">School words found</h3>
              <ul className="mt-3 space-y-2 text-base leading-7">
                {foundWords.map(([italian, english]) => (
                  <li key={italian}>
                    <strong data-no-translate lang="it">{italian}</strong> = <span data-no-translate lang={siteLang} dir={RTL_LANGS.has(siteLang) ? "rtl" : "ltr"}>{meaningFor(english)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-7">
        <h2 className="text-2xl font-bold">School-word glossary</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GLOSSARY.map(([italian, english]) => (
            <div key={italian} className="rounded-lg bg-secondary p-4 text-base leading-7">
              <strong data-no-translate lang="it">{italian}</strong>
              <br />
              <span data-no-translate lang={siteLang} dir={RTL_LANGS.has(siteLang) ? "rtl" : "ltr"}>{meaningFor(english)}</span>
            </div>
          ))}
        </div>
      </section>
    </SectionShell>
  );
}

function GradePlan() {
  const [grades, setGrades] = useState("6, 7, 5, 8");
  const [target, setTarget] = useState("7");
  const [futureCount, setFutureCount] = useState("2");

  const result = useMemo(() => {
    const values = grades
      .split(/[\s,;]+/)
      .map((value) => Number(value.replace(",", ".")))
      .filter((value) => Number.isFinite(value) && value >= 0 && value <= 10);
    const future = Math.max(1, Math.round(numberValue(futureCount)));
    const targetValue = Math.min(10, numberValue(target));
    const sum = values.reduce((total, value) => total + value, 0);
    const average = values.length ? sum / values.length : 0;
    const neededAverage = values.length
      ? (targetValue * (values.length + future) - sum) / future
      : targetValue;
    return { values, average, neededAverage, future, targetValue };
  }, [futureCount, grades, target]);

  const message =
    result.values.length === 0
      ? "Write your grades first, for example: 6, 7, 5, 8."
      : result.neededAverage <= 0
        ? "You already reached the target average. Keep your grades steady."
        : result.neededAverage > 10
          ? `This target is not possible with only ${result.future} more grade(s), because you would need ${result.neededAverage.toFixed(2)} average and the maximum is 10. Add more future grades or choose a closer target.`
          : `You need about ${result.neededAverage.toFixed(2)} average in the next ${result.future} grade(s).`;

  return (
    <SectionShell
      icon={<GraduationCap size={28} aria-hidden="true" />}
      title="Grade Plan"
      intro="Use Italian school grades from 0 to 10. See your average now and what grade you need next."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <label className="block text-base font-semibold" htmlFor="grades">
            Your grades
          </label>
          <input
            id="grades"
            value={grades}
            onChange={(event) => setGrades(event.target.value)}
            placeholder="6, 7, 5, 8"
            className="mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg"
          />
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Target average" value={target} onChange={setTarget} min="0" step="0.1" />
            <Field label="Future grades count" value={futureCount} onChange={setFutureCount} min="1" step="1" />
          </div>
        </section>
        <section className="rounded-xl border border-primary/30 bg-accent p-5 sm:p-7" aria-live="polite">
          <h2 className="text-2xl font-bold">Your plan</h2>
          <p className="mt-5 text-lg leading-8">
            Grades counted: <strong>{result.values.length}</strong>
            <br />
            Average now: <strong>{result.values.length ? result.average.toFixed(2) : "—"}</strong>
            <br />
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
  const [city, setCity] = useState("");
  const [need, setNeed] = useState("free school books");
  const query = `${need} ${city}`.trim();
  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  const questions = [
    "Buongiorno, ci sono libri gratuiti o usati per studenti?",
    "Buongiorno, dove posso studiare gratis dopo la scuola?",
    "Buongiorno, ci sono aiuti per mensa, trasporto o materiale scolastico?",
    "Buongiorno, quali documenti servono e qual è la scadenza?",
  ];

  return (
    <SectionShell
      icon={<MapPin size={28} aria-hidden="true" />}
      title="Local Help"
      intro="Find real help near your school without fake listings. ClearRead makes a safe search and gives you questions to ask the school office, library or Comune."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <h2 className="text-2xl font-bold">Search near you</h2>
          <label className="mt-5 block text-base font-semibold">
            What do you need?
            <select
              value={need}
              onChange={(event) => setNeed(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg"
            >
              <option value="free school books">Free school books</option>
              <option value="free study place library">Free study place / library</option>
              <option value="school meals help">School meals help</option>
              <option value="student transport discount">Transport discount</option>
              <option value="scholarship student help Comune">Scholarship / Comune help</option>
            </select>
          </label>
          <label className="mt-5 block text-base font-semibold">
            City or school area
            <input
              value={city}
              onChange={(event) => setCity(event.target.value)}
              placeholder="Example: Varese"
              className="mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3 text-lg"
            />
          </label>
          <a
            href={searchUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-primary px-6 text-base font-bold text-primary-foreground"
          >
            Search real local help
          </a>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Check the official school, library or Comune page before you go. Do not pay a random
            website for “free” help.
          </p>
        </section>

        <div className="space-y-6">
          <CheckList
            title="Places to ask"
            items={[
              "School office (segreteria)",
              "School library and public library",
              "Comune social services / education office",
              "Teacher or school counsellor",
              "Local charity or community centre",
            ]}
          />
          <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <BookOpenText aria-hidden="true" /> Italian questions to copy
            </h2>
            <div className="mt-5 space-y-4">
              {questions.map((question) => (
                <div key={question} className="rounded-lg bg-secondary p-4">
                  <p className="text-base leading-7" lang="it" data-no-translate>{question}</p>
                  <div className="mt-3">
                    <CopyButton text={question} label="Copy question" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </SectionShell>
  );
}

export function StudentHelpSection({ section }: { section: Exclude<StudentSection, "read"> }) {
  if (section === "money") return <MoneyPlan />;
  if (section === "form") return <FormHelp />;
  if (section === "language") return <LanguageHelp />;
  if (section === "grade") return <GradePlan />;
  return <LocalHelp />;
}
