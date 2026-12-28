import { useEffect, useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { initialSiteLanguage } from "./LanguageSetting";

// Cloudflare Worker with a Workers AI binding (free daily allocation).
// No key or secret in the browser: the Worker holds the AI binding.
const EXPLAIN_URL = "https://clearstudent-explain.webtechbuilds.workers.dev";

const STRINGS: Record<string, { title: string; intro: string; placeholder: string; button: string; busy: string; privacy: string; empty: string; failed: string; remaining: string; limit: string }> = {
  en: { title: "Mini-Clear · Explain simple", intro: "Paste one hard sentence. Mini-Clear explains it in easy words.", placeholder: "Paste a hard sentence here…", button: "Ask Mini-Clear", busy: "Explaining…", privacy: "Privacy: your text is sent to Cloudflare AI only when you press Ask Mini-Clear. Do not paste passwords or private documents.", empty: "Write or paste a hard sentence first.", failed: "Mini-Clear could not answer. Try again in a minute.", remaining: "Mini-Clear today: {n}/20 left", limit: "Mini-Clear limit finished today (20/20). Come back tomorrow." },
  it: { title: "Mini-Clear · Spiega semplice", intro: "Incolla una frase difficile. Mini-Clear la spiega con parole facili.", placeholder: "Incolla qui una frase difficile…", button: "Chiedi a Mini-Clear", busy: "Spiegazione…", privacy: "Privacy: il tuo testo va a Cloudflare AI solo quando premi Chiedi a Mini-Clear. Non incollare password o documenti privati.", empty: "Scrivi o incolla prima una frase difficile.", failed: "Mini-Clear non ha risposto. Riprova tra un minuto.", remaining: "Mini-Clear oggi: {n}/20 rimaste", limit: "Limite Mini-Clear finito oggi (20/20). Torna domani." },
  ur: { title: "Mini-Clear · آسان وضاحت", intro: "ایک مشکل جملہ چسپاں کریں۔ Mini-Clear آسان الفاظ میں سمجھائے گا۔", placeholder: "مشکل جملہ یہاں چسپاں کریں…", button: "Mini-Clear سے پوچھیں", busy: "سمجھا رہا ہے…", privacy: "رازداری: آپ کا متن صرف سمجھائیں دبانے پر Cloudflare AI کو جاتا ہے۔ پاس ورڈ یا نجی دستاویزات نہ چسپاں کریں۔", empty: "پہلے ایک مشکل جملہ لکھیں یا چسپاں کریں۔", failed: "Mini-Clear جواب نہیں دے سکا۔ ایک منٹ بعد کوشش کریں۔", remaining: "آج Mini-Clear: {n}/20 باقی", limit: "آج Mini-Clear کی حد ختم ہو گئی (20/20)۔ کل واپس آئیں۔" },
  es: { title: "Mini-Clear · Explicar simple", intro: "Pega una frase difícil. Mini-Clear la explica con palabras fáciles.", placeholder: "Pega aquí una frase difícil…", button: "Preguntar a Mini-Clear", busy: "Explicando…", privacy: "Privacidad: tu texto va a Cloudflare AI solo cuando pulsas Preguntar a Mini-Clear. No pegues contraseñas ni documentos privados.", empty: "Escribe o pega primero una frase difícil.", failed: "Mini-Clear no pudo responder. Inténtalo en un minuto.", remaining: "Mini-Clear hoy: quedan {n}/20", limit: "Límite de Mini-Clear terminado hoy (20/20). Vuelve mañana." },
  fr: { title: "Mini-Clear · Expliquer simple", intro: "Colle une phrase difficile. Mini-Clear l'explique avec des mots faciles.", placeholder: "Colle ici une phrase difficile…", button: "Demander à Mini-Clear", busy: "Explication…", privacy: "Confidentialité : ton texte va à Cloudflare AI seulement quand tu appuies sur Demander à Mini-Clear. Ne colle pas de mots de passe ni de documents privés.", empty: "Écris ou colle d'abord une phrase difficile.", failed: "Mini-Clear n'a pas pu répondre. Réessaie dans une minute.", remaining: "Mini-Clear aujourd'hui : {n}/20 restantes", limit: "Limite Mini-Clear finie aujourd'hui (20/20). Reviens demain." },
  de: { title: "Mini-Clear · Einfach erklären", intro: "Füge einen schwierigen Satz ein. Mini-Clear erklärt ihn mit leichten Wörtern.", placeholder: "Schwierigen Satz hier einfügen…", button: "Mini-Clear fragen", busy: "Erklärt…", privacy: "Datenschutz: Dein Text geht nur an Cloudflare AI, wenn du Mini-Clear fragen drückst. Keine Passwörter oder privaten Dokumente einfügen.", empty: "Schreibe oder füge zuerst einen schwierigen Satz ein.", failed: "Mini-Clear konnte nicht antworten. Versuche es in einer Minute erneut.", remaining: "Mini-Clear heute: {n}/20 übrig", limit: "Mini-Clear-Limit heute fertig (20/20). Komm morgen wieder." },
  pt: { title: "Mini-Clear · Explicar simples", intro: "Cola uma frase difícil. Mini-Clear explica com palavras fáceis.", placeholder: "Cola aqui uma frase difícil…", button: "Perguntar ao Mini-Clear", busy: "A explicar…", privacy: "Privacidade: o teu texto vai para a Cloudflare AI só quando carregas Perguntar ao Mini-Clear. Não coles palavras-passe nem documentos privados.", empty: "Escreve ou cola primeiro uma frase difícil.", failed: "Mini-Clear não conseguiu responder. Tenta daqui a um minuto.", remaining: "Mini-Clear hoje: restam {n}/20", limit: "Limite do Mini-Clear terminado hoje (20/20). Volta amanhã." },
  ar: { title: "Mini-Clear · شرح بسيط", intro: "الصق جملة صعبة واحدة. سيشرحها Mini-Clear بكلمات سهلة.", placeholder: "الصق جملة صعبة هنا…", button: "اسأل Mini-Clear", busy: "جارٍ الشرح…", privacy: "الخصوصية: يُرسل نصك إلى Cloudflare AI فقط عند الضغط على اسأل Mini-Clear. لا تلصق كلمات مرور أو مستندات خاصة.", empty: "اكتب أو الصق جملة صعبة أولًا.", failed: "لم يستطع Mini-Clear الرد. حاول بعد دقيقة.", remaining: "Mini-Clear اليوم: متبقية {n}/20", limit: "انتهى حد Mini-Clear اليوم (20/20). عد غدًا." },
  hi: { title: "Mini-Clear · आसान समझाएँ", intro: "एक कठिन वाक्य चिपकाएँ। Mini-Clear आसान शब्दों में समझाएगा।", placeholder: "कठिन वाक्य यहाँ चिपकाएँ…", button: "Mini-Clear से पूछें", busy: "समझा रहा है…", privacy: "गोपनीयता: आपका पाठ केवल समझाएँ दबाने पर Cloudflare AI को जाता है। पासवर्ड या निजी दस्तावेज़ न चिपकाएँ।", empty: "पहले एक कठिन वाक्य लिखें या चिपकाएँ।", failed: "Mini-Clear जवाब नहीं दे सका। एक मिनट बाद कोशिश करें।", remaining: "आज Mini-Clear: {n}/20 बचे", limit: "आज Mini-Clear की सीमा खत्म (20/20)। कल वापस आएँ।" },
  pa: { title: "Mini-Clear · ਸੌਖਾ ਸਮਝਾਓ", intro: "ਇੱਕ ਔਖਾ ਵਾਕ ਚਿਪਕਾਓ। Mini-Clear ਸੌਖੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਸਮਝਾਏਗਾ।", placeholder: "ਔਖਾ ਵਾਕ ਇੱਥੇ ਚਿਪਕਾਓ…", button: "Mini-Clear ਨੂੰ ਪੁੱਛੋ", busy: "ਸਮਝਾ ਰਿਹਾ ਹੈ…", privacy: "ਗੋਪਨੀਯਤਾ: ਤੁਹਾਡਾ ਪਾਠ ਸਿਰਫ਼ ਸਮਝਾਓ ਦਬਾਉਣ ਤੇ Cloudflare AI ਨੂੰ ਜਾਂਦਾ ਹੈ। ਪਾਸਵਰਡ ਜਾਂ ਨਿੱਜੀ ਦਸਤਾਵੇਜ਼ ਨਾ ਚਿਪਕਾਓ।", empty: "ਪਹਿਲਾਂ ਇੱਕ ਔਖਾ ਵਾਕ ਲਿਖੋ ਜਾਂ ਚਿਪਕਾਓ।", failed: "Mini-Clear ਜਵਾਬ ਨਹੀਂ ਦੇ ਸਕਿਆ। ਇੱਕ ਮਿੰਟ ਬਾਅਦ ਕੋਸ਼ਿਸ਼ ਕਰੋ।", remaining: "ਅੱਜ Mini-Clear: {n}/20 ਬਾਕੀ", limit: "ਅੱਜ Mini-Clear ਦੀ ਸੀਮਾ ਖਤਮ (20/20)। ਕੱਲ੍ਹ ਵਾਪਸ ਆਓ।" },
  uk: { title: "Mini-Clear · Пояснити просто", intro: "Встав одне важке речення. Mini-Clear пояснить його легкими словами.", placeholder: "Встав важке речення сюди…", button: "Запитати Mini-Clear", busy: "Пояснює…", privacy: "Приватність: твій текст іде до Cloudflare AI лише коли натискаєш Запитати Mini-Clear. Не вставляй паролі чи приватні документи.", empty: "Спочатку напиши або встав важке речення.", failed: "Mini-Clear не зміг відповісти. Спробуй за хвилину.", remaining: "Mini-Clear сьогодні: залишилось {n}/20", limit: "Ліміт Mini-Clear на сьогодні закінчився (20/20). Повернись завтра." },
  "zh-CN": { title: "Mini-Clear · 简单解释", intro: "粘贴一个难句。Mini-Clear 会用简单的话解释。", placeholder: "在这里粘贴难句…", button: "问 Mini-Clear", busy: "解释中…", privacy: "隐私：只有当你按下问 Mini-Clear 时，你的文本才会发送到 Cloudflare AI。不要粘贴密码或私人文件。", empty: "先写或粘贴一个难句。", failed: "Mini-Clear 无法回答。一分钟后再试。", remaining: "今天 Mini-Clear：剩余 {n}/20", limit: "今天 Mini-Clear 已达上限 (20/20)。明天再来。" },
};

const DAILY_LIMIT = 20;
const USAGE_KEY = "clearstudent-mini-clear-usage";
const USAGE_EVENT = "clearstudent-mini-clear-usage-change";
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function readUsed() { try { const raw = JSON.parse(localStorage.getItem(USAGE_KEY) || "null"); return raw?.date === todayKey() ? Math.min(DAILY_LIMIT, Math.max(0, Number(raw.count) || 0)) : 0; } catch { return 0; } }
function writeUsed(count: number) { const clean = Math.min(DAILY_LIMIT, Math.max(0, count)); try { localStorage.setItem(USAGE_KEY, JSON.stringify({ date: todayKey(), count: clean })); } catch {} window.dispatchEvent(new CustomEvent<number>(USAGE_EVENT, { detail: clean })); return clean; }

export function AiExplain({ initialText = "" }: { initialText?: string }) {
  const [language, setLanguage] = useState(initialSiteLanguage);
  const [text, setText] = useState(initialText);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(readUsed);
  useEffect(() => {
    const onChange = (event: Event) => setLanguage((event as CustomEvent<string>).detail || "en");
    const onUsage = (event: Event) => setUsed((event as CustomEvent<number>).detail ?? readUsed());
    const refresh = () => setUsed(readUsed());
    window.addEventListener("clearread-language", onChange);
    window.addEventListener(USAGE_EVENT, onUsage);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("clearread-language", onChange); window.removeEventListener(USAGE_EVENT, onUsage); window.removeEventListener("focus", refresh); };
  }, []);
  const s = STRINGS[language] || STRINGS.en!;
  const remaining = DAILY_LIMIT - used;

  async function explain() {
    const clean = text.trim();
    if (!clean) { setError(s.empty); setAnswer(""); return; }
    const currentUsed = readUsed(); setUsed(currentUsed);
    if (currentUsed >= DAILY_LIMIT) { setError(s.limit); setAnswer(""); return; }
    setUsed(writeUsed(currentUsed + 1));
    setBusy(true); setError(""); setAnswer("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(EXPLAIN_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: clean.slice(0, 1200), language }),
        signal: controller.signal,
      });
      const data = (await response.json().catch(() => null)) as { explanation?: string; error?: string } | null;
      if (!response.ok || !data?.explanation) throw new Error(data?.error || s.failed);
      setAnswer(data.explanation);
    } catch (caught) {
      setUsed(writeUsed(Math.max(0, readUsed() - 1)));
      setError(caught instanceof Error && caught.message ? caught.message : s.failed);
    } finally {
      window.clearTimeout(timeout);
      setBusy(false);
    }
  }

  return (
    <section className="w-full min-w-0 rounded-xl border border-primary/40 bg-card p-5 sm:p-7 help-card print:hidden" aria-label={s.title} data-no-translate>
      <h2 className="flex items-center gap-2 text-2xl font-bold">
        <Sparkles aria-hidden="true" /> {s.title}
      </h2>
      <p className="mt-3 text-base leading-7 text-muted-foreground">{s.intro}</p>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={s.placeholder}
        rows={3}
        maxLength={1200}
        className="mt-4 w-full rounded-lg border border-input bg-background px-3 py-3 text-lg text-foreground"
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={explain}
          disabled={busy || remaining <= 0}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground disabled:opacity-60"
        >
          {busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
          {busy ? s.busy : s.button}
        </button>
        <span className="text-sm text-muted-foreground">{text.length}/1200</span>
        <span className="text-sm font-semibold text-muted-foreground" aria-live="polite">{s.remaining.replace("{n}", String(remaining))}</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{s.privacy}</p>
      {remaining <= 0 && <p className="mt-3 rounded-lg bg-secondary p-4 text-base leading-7" role="alert">{s.limit}</p>}
      {error && <p className="mt-4 rounded-lg bg-secondary p-4 text-base leading-7" role="alert">{error}</p>}
      {answer && (
        <div className="mt-4 rounded-lg bg-accent p-4" aria-live="polite">
          <p className="whitespace-pre-wrap text-lg leading-8">{answer}</p>
        </div>
      )}
    </section>
  );
}
