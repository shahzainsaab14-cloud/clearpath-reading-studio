import { useEffect, useRef, useState } from "react";
import { Globe2, LoaderCircle } from "lucide-react";

/** Site-wide UI language. User document text is never sent for translation. */
export const LANGUAGES = [
  ["en", "English"],
  ["it", "Italiano"],
  ["ur", "اردو"],
  ["es", "Español"],
  ["fr", "Français"],
  ["de", "Deutsch"],
  ["pt", "Português"],
  ["ar", "العربية"],
  ["hi", "हिन्दी"],
  ["pa", "ਪੰਜਾਬੀ"],
  ["bn", "বাংলা"],
  ["zh-CN", "中文"],
  ["zh-TW", "繁體中文"],
  ["ja", "日本語"],
  ["ko", "한국어"],
  ["ru", "Русский"],
  ["tr", "Türkçe"],
  ["nl", "Nederlands"],
  ["pl", "Polski"],
  ["ro", "Română"],
  ["uk", "Українська"],
  ["sq", "Shqip"],
  ["am", "አማርኛ"],
  ["hy", "Հայերեն"],
  ["az", "Azərbaycan"],
  ["eu", "Euskara"],
  ["be", "Беларуская"],
  ["bs", "Bosanski"],
  ["bg", "Български"],
  ["ca", "Català"],
  ["ceb", "Cebuano"],
  ["co", "Corsu"],
  ["hr", "Hrvatski"],
  ["cs", "Čeština"],
  ["da", "Dansk"],
  ["el", "Ελληνικά"],
  ["eo", "Esperanto"],
  ["et", "Eesti"],
  ["fa", "فارسی"],
  ["fi", "Suomi"],
  ["fy", "Frysk"],
  ["gl", "Galego"],
  ["ka", "ქართული"],
  ["gu", "ગુજરાતી"],
  ["ht", "Kreyòl ayisyen"],
  ["ha", "Hausa"],
  ["haw", "ʻŌlelo Hawaiʻi"],
  ["he", "עברית"],
  ["hmn", "Hmong"],
  ["hu", "Magyar"],
  ["is", "Íslenska"],
  ["ig", "Igbo"],
  ["id", "Bahasa Indonesia"],
  ["ga", "Gaeilge"],
  ["jv", "Basa Jawa"],
  ["kn", "ಕನ್ನಡ"],
  ["kk", "Қазақша"],
  ["km", "ខ្មែរ"],
  ["ku", "Kurdî"],
  ["ky", "Кыргызча"],
  ["lo", "ລາວ"],
  ["la", "Latina"],
  ["lv", "Latviešu"],
  ["lt", "Lietuvių"],
  ["lb", "Lëtzebuergesch"],
  ["mk", "Македонски"],
  ["mg", "Malagasy"],
  ["ms", "Bahasa Melayu"],
  ["ml", "മലയാളം"],
  ["mt", "Malti"],
  ["mi", "Te reo Māori"],
  ["mr", "मराठी"],
  ["mn", "Монгол"],
  ["my", "မြန်မာ"],
  ["ne", "नेपाली"],
  ["no", "Norsk"],
  ["ny", "Chichewa"],
  ["or", "ଓଡ଼ିଆ"],
  ["ps", "پښتو"],
  ["si", "සිංහල"],
  ["sk", "Slovenčina"],
  ["sl", "Slovenščina"],
  ["so", "Soomaali"],
  ["st", "Sesotho"],
  ["su", "Basa Sunda"],
  ["sw", "Kiswahili"],
  ["sv", "Svenska"],
  ["tg", "Тоҷикӣ"],
  ["ta", "தமிழ்"],
  ["te", "తెలుగు"],
  ["th", "ไทย"],
  ["uz", "Oʻzbek"],
  ["vi", "Tiếng Việt"],
  ["cy", "Cymraeg"],
  ["xh", "isiXhosa"],
  ["yi", "ייִדיש"],
  ["yo", "Yorùbá"],
  ["zu", "isiZulu"],
  ["af", "Afrikaans"],
  ["sr", "Српски"],
  ["sd", "سنڌي"],
  ["sm", "Gagana Samoa"],
  ["sn", "chiShona"],
  ["as", "অসমীয়া"],
  ["dv", "ދިވެހި"],
  ["sa", "संस्कृतम्"],
  ["bo", "བོད་སྐད"],
  ["ug", "ئۇيغۇرچە"],
  ["tt", "Татарча"],
  ["tk", "Türkmen"],
  ["rw", "Kinyarwanda"],
  ["oc", "Occitan"],
  ["mhr", "Марий йылме"],
] as const;
const RTL = new Set(["ur", "ar", "fa", "he", "ps", "sd", "dv", "ug", "yi"]);
const CORE_KEYS = ["Read","Money Plan","Form Help","Language Help","Grade Plan","Local Help","Reading workspace","Local only · Nothing uploaded","Print / Save PDF","Language","Document","Reading controls","Words","Reading font","Reading aids","Read aloud","Play","Pause","Resume","Loading","Stop"] as const;
// Built-in core UI for main languages; everything else uses free MyMemory + cache.
const CORE: Record<string, string[]> = {
  it:["Leggi","Piano soldi","Aiuto moduli","Aiuto lingua","Piano voti","Aiuto locale","Spazio di lettura","Solo locale · Nulla caricato","Stampa / Salva PDF","Lingua","Documento","Controlli lettura","Parole","Carattere lettura","Aiuti lettura","Leggi ad alta voce","Riproduci","Pausa","Riprendi","Caricamento","Ferma"],
  ur:["پڑھیں","پیسوں کا منصوبہ","فارم مدد","زبان مدد","نمبروں کا منصوبہ","مقامی مدد","مطالعے کی جگہ","صرف مقامی · کچھ اپ لوڈ نہیں","پرنٹ / PDF محفوظ کریں","زبان","دستاویز","مطالعے کے کنٹرول","الفاظ","مطالعے کا فونٹ","مطالعے کی مدد","اونچی آواز میں پڑھیں","چلائیں","روکیں","جاری رکھیں","لوڈ ہو رہا ہے","بند کریں"],
  es:["Leer","Plan de dinero","Ayuda con formularios","Ayuda de idioma","Plan de notas","Ayuda local","Espacio de lectura","Solo local · Nada subido","Imprimir / Guardar PDF","Idioma","Documento","Controles de lectura","Palabras","Fuente de lectura","Ayudas de lectura","Leer en voz alta","Reproducir","Pausar","Continuar","Cargando","Detener"],
  fr:["Lire","Plan argent","Aide formulaires","Aide langue","Plan notes","Aide locale","Espace de lecture","Local uniquement · Rien envoyé","Imprimer / Enregistrer PDF","Langue","Document","Contrôles de lecture","Mots","Police de lecture","Aides de lecture","Lire à voix haute","Lire","Pause","Reprendre","Chargement","Arrêter"],
  de:["Lesen","Geldplan","Formularhilfe","Sprachhilfe","Notenplan","Lokale Hilfe","Lesebereich","Nur lokal · Nichts hochgeladen","Drucken / PDF speichern","Sprache","Dokument","Lesesteuerung","Wörter","Leseschrift","Lesehilfen","Vorlesen","Abspielen","Pause","Fortsetzen","Lädt","Stopp"],
  pt:["Ler","Plano de dinheiro","Ajuda com formulários","Ajuda de idioma","Plano de notas","Ajuda local","Espaço de leitura","Só local · Nada enviado","Imprimir / Guardar PDF","Idioma","Documento","Controlos de leitura","Palavras","Fonte de leitura","Ajudas de leitura","Ler em voz alta","Reproduzir","Pausar","Continuar","A carregar","Parar"],
  ar:["اقرأ","خطة المال","مساعدة النماذج","مساعدة اللغة","خطة الدرجات","مساعدة محلية","مساحة القراءة","محلي فقط · لا شيء مرفوع","طباعة / حفظ PDF","اللغة","المستند","أدوات القراءة","الكلمات","خط القراءة","مساعدات القراءة","القراءة بصوت عالٍ","تشغيل","إيقاف مؤقت","استئناف","جارٍ التحميل","إيقاف"],
  hi:["पढ़ें","पैसे की योजना","फॉर्म मदद","भाषा मदद","ग्रेड योजना","स्थानीय मदद","पढ़ने की जगह","केवल स्थानीय · कुछ अपलोड नहीं","प्रिंट / PDF सहेजें","भाषा","दस्तावेज़","पढ़ने के नियंत्रण","शब्द","पढ़ने का फ़ॉन्ट","पढ़ने की मदद","ज़ोर से पढ़ें","चलाएँ","रोकें","जारी रखें","लोड हो रहा है","बंद करें"],
  pa:["ਪੜ੍ਹੋ","ਪੈਸੇ ਦੀ ਯੋਜਨਾ","ਫਾਰਮ ਮਦਦ","ਭਾਸ਼ਾ ਮਦਦ","ਗ੍ਰੇਡ ਯੋਜਨਾ","ਸਥਾਨਕ ਮਦਦ","ਪੜ੍ਹਨ ਦੀ ਥਾਂ","ਸਿਰਫ਼ ਸਥਾਨਕ · ਕੁਝ ਅੱਪਲੋਡ ਨਹੀਂ","ਪ੍ਰਿੰਟ / PDF ਸੰਭਾਲੋ","ਭਾਸ਼ਾ","ਦਸਤਾਵੇਜ਼","ਪੜ੍ਹਨ ਦੇ ਕੰਟਰੋਲ","ਸ਼ਬਦ","ਪੜ੍ਹਨ ਦਾ ਫੌਂਟ","ਪੜ੍ਹਨ ਦੀ ਮਦਦ","ਉੱਚੀ ਪੜ੍ਹੋ","ਚਲਾਓ","ਰੋਕੋ","ਜਾਰੀ ਰੱਖੋ","ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ","ਬੰਦ ਕਰੋ"],
  bn:["পড়ুন","টাকার পরিকল্পনা","ফর্ম সাহায্য","ভাষা সাহায্য","গ্রেড পরিকল্পনা","স্থানীয় সাহায্য","পড়ার জায়গা","শুধু স্থানীয় · কিছু আপলোড নয়","ছাপুন / PDF সংরক্ষণ","ভাষা","নথি","পড়ার নিয়ন্ত্রণ","শব্দ","পড়ার ফন্ট","পড়ার সাহায্য","জোরে পড়ুন","চালান","থামান","চালিয়ে যান","লোড হচ্ছে","বন্ধ করুন"],
  "zh-CN":["阅读","资金计划","表格帮助","语言帮助","成绩计划","本地帮助","阅读空间","仅本地 · 未上传","打印 / 保存 PDF","语言","文档","阅读控制","字数","阅读字体","阅读辅助","朗读","播放","暂停","继续","加载中","停止"],
  ja:["読む","お金の計画","フォームの助け","言語の助け","成績の計画","地元の助け","読書スペース","ローカルのみ · アップロードなし","印刷 / PDF保存","言語","文書","読書コントロール","単語","読書フォント","読書サポート","読み上げ","再生","一時停止","再開","読み込み中","停止"],
  ko:["읽기","돈 계획","양식 도움","언어 도움","성적 계획","지역 도움","읽기 공간","로컬만 · 업로드 없음","인쇄 / PDF 저장","언어","문서","읽기 설정","단어","읽기 글꼴","읽기 도움","소리 내어 읽기","재생","일시정지","계속","로딩 중","중지"],
  ru:["Читать","Денежный план","Помощь с формами","Языковая помощь","План оценок","Местная помощь","Пространство чтения","Только локально · Ничего не загружено","Печать / Сохранить PDF","Язык","Документ","Настройки чтения","Слова","Шрифт чтения","Помощь при чтении","Читать вслух","Играть","Пауза","Продолжить","Загрузка","Стоп"],
  tr:["Oku","Para planı","Form yardımı","Dil yardımı","Not planı","Yerel yardım","Okuma alanı","Yalnızca yerel · Yükleme yok","Yazdır / PDF kaydet","Dil","Belge","Okuma kontrolleri","Kelimeler","Okuma yazı tipi","Okuma yardımları","Sesli oku","Oynat","Duraklat","Devam et","Yükleniyor","Durdur"],
  nl:["Lezen","Geldplan","Formulierhulp","Taalhulp","Cijferplan","Lokale hulp","Leesruimte","Alleen lokaal · Niets geüpload","Afdrukken / PDF opslaan","Taal","Document","Leesbediening","Woorden","Leeslettertype","Leeshulpen","Voorlezen","Afspelen","Pauzeren","Hervatten","Laden","Stop"],
  pl:["Czytaj","Plan pieniędzy","Pomoc z formularzami","Pomoc językowa","Plan ocen","Pomoc lokalna","Przestrzeń czytania","Tylko lokalnie · Nic nie wysłano","Drukuj / Zapisz PDF","Język","Dokument","Sterowanie czytaniem","Słowa","Czcionka czytania","Pomoc w czytaniu","Czytaj na głos","Odtwórz","Pauza","Wznów","Ładowanie","Stop"],
  ro:["Citește","Plan de bani","Ajutor formulare","Ajutor limbă","Plan note","Ajutor local","Spațiu de citire","Doar local · Nimic încărcat","Tipărește / Salvează PDF","Limbă","Document","Controale citire","Cuvinte","Font citire","Ajutoare citire","Citește cu voce tare","Redă","Pauză","Continuă","Se încarcă","Oprește"],
  uk:["Читати","Грошовий план","Допомога з формами","Мовна допомога","План оцінок","Місцева допомога","Простір читання","Лише локально · Нічого не завантажено","Друк / Зберегти PDF","Мова","Документ","Керування читанням","Слова","Шрифт читання","Допомога читання","Читати вголос","Грати","Пауза","Продовжити","Завантаження","Стоп"],
};
const SKIP = "[data-no-translate],.document-sheet,script,style,select,option,[contenteditable='true']";
const originals = new WeakMap<Text, { source: string; applied: string }>();
const attrOriginals = new WeakMap<Element, Map<string, { source: string; applied: string }>>();
const cacheKey = "clearread-ui-translations-v1";

function loadCache(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch { return {}; }
}
function coreTranslation(lang: string, text: string) {
  const i = CORE_KEYS.indexOf(text as (typeof CORE_KEYS)[number]);
  return i >= 0 ? CORE[lang]?.[i] : undefined;
}
async function translateText(lang: string, text: string, cache: Record<string, string>) {
  const core = coreTranslation(lang, text);
  if (core) return core;
  const key = `${lang}|${text}`;
  if (cache[key]) return cache[key];
  try {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=en|${encodeURIComponent(lang)}`);
    const d = await r.json();
    const out = d?.responseData?.translatedText;
    if (typeof out === "string" && out.trim() && !/INVALID|QUERY LENGTH|MYMEMORY WARNING/i.test(out)) {
      cache[key] = out.trim();
      return cache[key];
    }
  } catch { /* English fallback */ }
  return text;
}
const translatable = (s: string) => /[A-Za-z]{2,}/.test(s) && s.trim() !== "ClearRead" && s.length < 500;

export function LanguageSetting() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem("clearread-language") || "en"; } catch { return "en"; }
  });
  const [busy, setBusy] = useState(false);
  const runRef = useRef(0);

  useEffect(() => {
    try { localStorage.setItem("clearread-language", lang); } catch { /* ignore */ }
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.has(lang) ? "rtl" : "ltr";
    const run = ++runRef.current;
    let applying = false;
    let timer: number | undefined;

    const apply = async () => {
      if (run !== runRef.current) return;
      const cache = loadCache();
      type Job = { get: () => string; set: (v: string) => void; source: string };
      const jobs: Job[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const textNode = node as Text;
        const parent = textNode.parentElement;
        if (!parent || parent.closest(SKIP) || parent.closest("textarea")) continue;
        const current = textNode.nodeValue || "";
        const saved = originals.get(textNode);
        const source = saved && current === saved.applied ? saved.source : current;
        if (!translatable(source.trim())) continue;
        jobs.push({
          source,
          get: () => textNode.nodeValue || "",
          set: (v) => {
            const lead = source.match(/^\s*/)?.[0] || "";
            const trail = source.match(/\s*$/)?.[0] || "";
            const applied = lead + v + trail;
            originals.set(textNode, { source, applied });
            if (textNode.nodeValue !== applied) textNode.nodeValue = applied;
          },
        });
      }
      document.querySelectorAll<HTMLElement>("[placeholder],[aria-label],[title]").forEach((el) => {
        if (el.closest(SKIP)) return;
        for (const attr of ["placeholder", "aria-label", "title"]) {
          const current = el.getAttribute(attr);
          if (!current) continue;
          let map = attrOriginals.get(el);
          if (!map) { map = new Map(); attrOriginals.set(el, map); }
          const saved = map.get(attr);
          const source = saved && current === saved.applied ? saved.source : current;
          if (!translatable(source.trim())) continue;
          jobs.push({
            source,
            get: () => el.getAttribute(attr) || "",
            set: (v) => { map!.set(attr, { source, applied: v }); if (el.getAttribute(attr) !== v) el.setAttribute(attr, v); },
          });
        }
      });

      if (lang === "en") {
        applying = true;
        jobs.forEach((j) => j.set(j.source.trim()));
        applying = false;
        return;
      }
      const unique = [...new Set(jobs.map((j) => j.source.trim()))];
      const results = new Map<string, string>();
      setBusy(true);
      let index = 0;
      await Promise.all(Array.from({ length: 4 }, async () => {
        while (index < unique.length && run === runRef.current) {
          const text = unique[index++];
          results.set(text, await translateText(lang, text, cache));
        }
      }));
      if (run !== runRef.current) return;
      try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* cache full: ignore */ }
      applying = true;
      jobs.forEach((j) => j.set(results.get(j.source.trim()) || j.source.trim()));
      applying = false;
      setBusy(false);
    };

    void apply();
    const observer = new MutationObserver(() => {
      if (applying) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void apply(), 350);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [lang]);

  return (
    <label data-no-translate className="flex shrink-0 items-center gap-1.5 text-xs font-semibold" title="Language">
      <Globe2 size={16} aria-hidden="true" />
      <span className="hidden lg:inline">Language</span>
      <input
        aria-label="Language"
        list="clearread-languages"
        defaultValue={LANGUAGES.find(([code]) => code === lang)?.[1] || "English"}
        key={lang}
        placeholder="Search language…"
        onChange={(e) => {
          const found = LANGUAGES.find(([, label]) => label.toLowerCase() === e.target.value.trim().toLowerCase());
          if (found) setLang(found[0]);
        }}
        className="h-9 w-[118px] rounded-md border border-input bg-card px-2 text-xs font-semibold text-foreground sm:w-[150px]"
      />
      <datalist id="clearread-languages">
        {LANGUAGES.map(([code, label]) => <option key={code} value={label} />)}
      </datalist>
      {busy && <LoaderCircle size={14} className="animate-spin" aria-label="Translating" />}
    </label>
  );
}
