import { useEffect, useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { initialSiteLanguage } from "./LanguageSetting";

// Cloudflare Worker with a Workers AI binding (free daily allocation).
// No key or secret in the browser: the Worker holds the AI binding.
const EXPLAIN_URL = "https://clearstudent-explain.webtechbuilds.workers.dev";

const STRINGS: Record<string, { title: string; intro: string; placeholder: string; button: string; busy: string; privacy: string; empty: string; failed: string }> = {
  en: { title: "Explain simple AI", intro: "Paste one hard sentence. AI explains it in easy words.", placeholder: "Paste a hard sentence here…", button: "Explain simple", busy: "Explaining…", privacy: "Privacy: your text is sent to Cloudflare AI only when you press Explain. Do not paste passwords or private documents.", empty: "Write or paste a hard sentence first.", failed: "AI could not answer. Try again in a minute." },
  it: { title: "Spiega semplice AI", intro: "Incolla una frase difficile. L'AI la spiega con parole facili.", placeholder: "Incolla qui una frase difficile…", button: "Spiega semplice", busy: "Spiegazione…", privacy: "Privacy: il tuo testo va a Cloudflare AI solo quando premi Spiega. Non incollare password o documenti privati.", empty: "Scrivi o incolla prima una frase difficile.", failed: "L'AI non ha risposto. Riprova tra un minuto." },
  ur: { title: "آسان AI وضاحت", intro: "ایک مشکل جملہ چسپاں کریں۔ AI آسان الفاظ میں سمجھائے گا۔", placeholder: "مشکل جملہ یہاں چسپاں کریں…", button: "آسان سمجھائیں", busy: "سمجھا رہا ہے…", privacy: "رازداری: آپ کا متن صرف سمجھائیں دبانے پر Cloudflare AI کو جاتا ہے۔ پاس ورڈ یا نجی دستاویزات نہ چسپاں کریں۔", empty: "پہلے ایک مشکل جملہ لکھیں یا چسپاں کریں۔", failed: "AI جواب نہیں دے سکا۔ ایک منٹ بعد کوشش کریں۔" },
  es: { title: "Explicar simple IA", intro: "Pega una frase difícil. La IA la explica con palabras fáciles.", placeholder: "Pega aquí una frase difícil…", button: "Explicar simple", busy: "Explicando…", privacy: "Privacidad: tu texto va a Cloudflare AI solo cuando pulsas Explicar. No pegues contraseñas ni documentos privados.", empty: "Escribe o pega primero una frase difícil.", failed: "La IA no pudo responder. Inténtalo en un minuto." },
  fr: { title: "Expliquer simple IA", intro: "Colle une phrase difficile. L'IA l'explique avec des mots faciles.", placeholder: "Colle ici une phrase difficile…", button: "Expliquer simple", busy: "Explication…", privacy: "Confidentialité : ton texte va à Cloudflare AI seulement quand tu appuies sur Expliquer. Ne colle pas de mots de passe ni de documents privés.", empty: "Écris ou colle d'abord une phrase difficile.", failed: "L'IA n'a pas pu répondre. Réessaie dans une minute." },
  de: { title: "Einfach erklären KI", intro: "Füge einen schwierigen Satz ein. Die KI erklärt ihn mit leichten Wörtern.", placeholder: "Schwierigen Satz hier einfügen…", button: "Einfach erklären", busy: "Erklärt…", privacy: "Datenschutz: Dein Text geht nur an Cloudflare AI, wenn du Erklären drückst. Keine Passwörter oder privaten Dokumente einfügen.", empty: "Schreibe oder füge zuerst einen schwierigen Satz ein.", failed: "Die KI konnte nicht antworten. Versuche es in einer Minute erneut." },
  pt: { title: "Explicar simples IA", intro: "Cola uma frase difícil. A IA explica com palavras fáceis.", placeholder: "Cola aqui uma frase difícil…", button: "Explicar simples", busy: "A explicar…", privacy: "Privacidade: o teu texto vai para a Cloudflare AI só quando carregas Explicar. Não coles palavras-passe nem documentos privados.", empty: "Escreve ou cola primeiro uma frase difícil.", failed: "A IA não conseguiu responder. Tenta daqui a um minuto." },
  ar: { title: "شرح بسيط بالذكاء الاصطناعي", intro: "الصق جملة صعبة واحدة. سيشرحها الذكاء الاصطناعي بكلمات سهلة.", placeholder: "الصق جملة صعبة هنا…", button: "اشرح ببساطة", busy: "جارٍ الشرح…", privacy: "الخصوصية: يُرسل نصك إلى Cloudflare AI فقط عند الضغط على اشرح. لا تلصق كلمات مرور أو مستندات خاصة.", empty: "اكتب أو الصق جملة صعبة أولًا.", failed: "لم يستطع الذكاء الاصطناعي الرد. حاول بعد دقيقة." },
  hi: { title: "आसान AI समझाएँ", intro: "एक कठिन वाक्य चिपकाएँ। AI आसान शब्दों में समझाएगा।", placeholder: "कठिन वाक्य यहाँ चिपकाएँ…", button: "आसान समझाएँ", busy: "समझा रहा है…", privacy: "गोपनीयता: आपका पाठ केवल समझाएँ दबाने पर Cloudflare AI को जाता है। पासवर्ड या निजी दस्तावेज़ न चिपकाएँ।", empty: "पहले एक कठिन वाक्य लिखें या चिपकाएँ।", failed: "AI जवाब नहीं दे सका। एक मिनट बाद कोशिश करें।" },
  pa: { title: "ਸੌਖਾ AI ਸਮਝਾਓ", intro: "ਇੱਕ ਔਖਾ ਵਾਕ ਚਿਪਕਾਓ। AI ਸੌਖੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਸਮਝਾਏਗਾ।", placeholder: "ਔਖਾ ਵਾਕ ਇੱਥੇ ਚਿਪਕਾਓ…", button: "ਸੌਖਾ ਸਮਝਾਓ", busy: "ਸਮਝਾ ਰਿਹਾ ਹੈ…", privacy: "ਗੋਪਨੀਯਤਾ: ਤੁਹਾਡਾ ਪਾਠ ਸਿਰਫ਼ ਸਮਝਾਓ ਦਬਾਉਣ ਤੇ Cloudflare AI ਨੂੰ ਜਾਂਦਾ ਹੈ। ਪਾਸਵਰਡ ਜਾਂ ਨਿੱਜੀ ਦਸਤਾਵੇਜ਼ ਨਾ ਚਿਪਕਾਓ।", empty: "ਪਹਿਲਾਂ ਇੱਕ ਔਖਾ ਵਾਕ ਲਿਖੋ ਜਾਂ ਚਿਪਕਾਓ।", failed: "AI ਜਵਾਬ ਨਹੀਂ ਦੇ ਸਕਿਆ। ਇੱਕ ਮਿੰਟ ਬਾਅਦ ਕੋਸ਼ਿਸ਼ ਕਰੋ।" },
  uk: { title: "Пояснити просто ШІ", intro: "Встав одне важке речення. ШІ пояснить його легкими словами.", placeholder: "Встав важке речення сюди…", button: "Пояснити просто", busy: "Пояснює…", privacy: "Приватність: твій текст іде до Cloudflare AI лише коли натискаєш Пояснити. Не вставляй паролі чи приватні документи.", empty: "Спочатку напиши або встав важке речення.", failed: "ШІ не зміг відповісти. Спробуй за хвилину." },
  "zh-CN": { title: "AI 简单解释", intro: "粘贴一个难句。AI 会用简单的话解释。", placeholder: "在这里粘贴难句…", button: "简单解释", busy: "解释中…", privacy: "隐私：只有当你按下解释时，你的文本才会发送到 Cloudflare AI。不要粘贴密码或私人文件。", empty: "先写或粘贴一个难句。", failed: "AI 无法回答。一分钟后再试。" },
};

export function AiExplain({ initialText = "" }: { initialText?: string }) {
  const [language, setLanguage] = useState(initialSiteLanguage);
  const [text, setText] = useState(initialText);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const onChange = (event: Event) => setLanguage((event as CustomEvent<string>).detail || "en");
    window.addEventListener("clearread-language", onChange);
    return () => window.removeEventListener("clearread-language", onChange);
  }, []);
  const s = STRINGS[language] || STRINGS.en!;

  async function explain() {
    const clean = text.trim();
    if (!clean) { setError(s.empty); setAnswer(""); return; }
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
          disabled={busy}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground disabled:opacity-60"
        >
          {busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
          {busy ? s.busy : s.button}
        </button>
        <span className="text-sm text-muted-foreground">{text.length}/1200</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{s.privacy}</p>
      {error && <p className="mt-4 rounded-lg bg-secondary p-4 text-base leading-7" role="alert">{error}</p>}
      {answer && (
        <div className="mt-4 rounded-lg bg-accent p-4" aria-live="polite">
          <p className="whitespace-pre-wrap text-lg leading-8">{answer}</p>
        </div>
      )}
    </section>
  );
}
