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

// English names + country aliases so typing "Urdu", "Pakistan", "Italian" or
// "Italy" finds the language, not only its native name (e.g. اردو).
const ALIASES: Record<string, string> = {
  en: "english england america usa britain uk", it: "italian italy italia italiano",
  ur: "urdu pakistan pakistani", es: "spanish spain espana mexico espanol castellano",
  fr: "french france francais", de: "german germany deutschland deutsch",
  pt: "portuguese portugal brazil brasil portugues", ar: "arabic arab saudi egypt uae dubai",
  hi: "hindi india indian", pa: "punjabi panjabi punjab pakistan india",
  bn: "bengali bangla bangladesh", "zh-CN": "chinese china mandarin simplified",
  "zh-TW": "chinese taiwan traditional mandarin", ja: "japanese japan nihongo",
  ko: "korean korea hangul", ru: "russian russia", tr: "turkish turkey turkiye turkce",
  nl: "dutch netherlands holland nederlands", pl: "polish poland polski",
  ro: "romanian romania romana", uk: "ukrainian ukraine ukraina",
  sq: "albanian albania shqip", am: "amharic ethiopia", hy: "armenian armenia",
  az: "azerbaijani azerbaijan azeri", eu: "basque spain euskara", be: "belarusian belarus",
  bs: "bosnian bosnia", bg: "bulgarian bulgaria", ca: "catalan catalonia spain catala",
  ceb: "cebuano philippines", co: "corsican corsica france", hr: "croatian croatia hrvatski",
  cs: "czech czechia cestina", da: "danish denmark dansk", el: "greek greece ellinika",
  eo: "esperanto", et: "estonian estonia eesti", fa: "persian farsi iran afghanistan",
  fi: "finnish finland suomi", fy: "frisian netherlands frysk", gl: "galician spain galego",
  ka: "georgian georgia", gu: "gujarati gujarat india", ht: "haitian creole haiti",
  ha: "hausa nigeria niger", haw: "hawaiian hawaii", he: "hebrew israel ivrit",
  hmn: "hmong", hu: "hungarian hungary magyar", is: "icelandic iceland islenska",
  ig: "igbo nigeria", id: "indonesian indonesia bahasa", ga: "irish ireland gaeilge",
  jv: "javanese java indonesia basa", kn: "kannada karnataka india", kk: "kazakh kazakhstan",
  km: "khmer cambodia", ku: "kurdish kurdistan kurdi", ky: "kyrgyz kyrgyzstan",
  lo: "lao laos", la: "latin latina", lv: "latvian latvia latviesu",
  lt: "lithuanian lithuania lietuviu", lb: "luxembourgish luxembourg letzebuergesch",
  mk: "macedonian macedonia", mg: "malagasy madagascar", ms: "malay malaysia bahasa melayu",
  ml: "malayalam kerala india", mt: "maltese malta malti", mi: "maori new zealand te reo",
  mr: "marathi maharashtra india", mn: "mongolian mongolia mongol", my: "burmese myanmar burma",
  ne: "nepali nepal", no: "norwegian norway norsk", ny: "chichewa malawi nyanja",
  or: "odia oriya odisha india", ps: "pashto pushto afghanistan pakistan pakhtun",
  si: "sinhala sri lanka sinhala", sk: "slovak slovakia slovencina", sl: "slovenian slovenia slovenscina",
  so: "somali somalia soomaali", st: "sesotho lesotho sotho", su: "sundanese sunda indonesia",
  sw: "swahili kenya tanzania kiswahili", sv: "swedish sweden svenska", tg: "tajik tajikistan",
  ta: "tamil india sri lanka", te: "telugu india", th: "thai thailand",
  uz: "uzbek uzbekistan ozbek", vi: "vietnamese vietnam tieng viet", cy: "welsh wales cymraeg",
  xh: "xhosa south africa isixhosa", yi: "yiddish jewish", yo: "yoruba nigeria",
  zu: "zulu south africa isizulu", af: "afrikaans south africa", sr: "serbian serbia srpski",
  sd: "sindhi sindh pakistan india", sm: "samoan samoa gagana", sn: "shona zimbabwe chishona",
  as: "assamese assam india", dv: "divehi dhivehi maldives", sa: "sanskrit india",
  bo: "tibetan tibet", ug: "uyghur uighur xinjiang", tt: "tatar tatarstan",
  tk: "turkmen turkmenistan", rw: "kinyarwanda rwanda", oc: "occitan france",
  mhr: "mari meadow mari russia",
};
const englishNames = (() => {
  try { return new Intl.DisplayNames(["en"], { type: "language" }); } catch { return null; }
})();
export type LanguageOption = { code: string; native: string; english: string; aliases: string; label: string };
export const LANGUAGE_OPTIONS: LanguageOption[] = LANGUAGES.map(([code, native]) => {
  let english = native;
  try { english = englishNames?.of(code) || native; } catch { english = native; }
  english = english.charAt(0).toUpperCase() + english.slice(1);
  return {
    code, native, english, aliases: ALIASES[code] || "",
    label: english.toLowerCase() === native.toLowerCase() ? english : `${english} — ${native}`,
  };
});
const normalizeSearch = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function searchLanguages(query: string): LanguageOption[] {
  const q = normalizeSearch(query);
  if (!q) return LANGUAGE_OPTIONS;
  const scored = LANGUAGE_OPTIONS.map((option) => {
    const fields = [option.english, option.native, option.code, option.aliases].map(normalizeSearch);
    const words = fields.flatMap((f) => f.split(" "));
    let score = -1;
    if (fields.some((f) => f === q)) score = 0;
    else if (words.some((w) => w === q)) score = 1;
    else if (fields.some((f) => f.startsWith(q)) || words.some((w) => w.startsWith(q))) score = 2;
    else if (fields.some((f) => f.includes(q))) score = 3;
    else if (q.split(" ").every((part) => fields.some((f) => f.includes(part)))) score = 4;
    return { option, score };
  }).filter((item) => item.score >= 0);
  return scored.sort((a, b) => a.score - b.score).map((item) => item.option);
}
const RTL = new Set(["ur", "ar", "fa", "he", "ps", "sd", "dv", "ug", "yi"]);
const CORE_KEYS = ["Read","Money Plan","Form Help","Language Help","Grade Plan","Local Help","Reading workspace","Local only · Nothing uploaded","Print / Save PDF","Language","Document","Reading controls","Words","Reading font","Reading aids","Read aloud","Play","Pause","Resume","Loading","Stop","For students and families","School documents, made clear.","Start reading","Plan my money"] as const;
// Built-in core UI for main languages; everything else uses free MyMemory + cache.
const CORE: Record<string, string[]> = {
  it:["Leggi","Piano soldi","Aiuto moduli","Aiuto lingua","Piano voti","Aiuto locale","Spazio di lettura","Solo locale · Nulla caricato","Stampa / Salva PDF","Lingua","Documento","Controlli lettura","Parole","Carattere lettura","Aiuti lettura","Leggi ad alta voce","Riproduci","Pausa","Riprendi","Caricamento","Ferma","Per studenti e famiglie","Documenti scolastici, resi chiari.","Inizia a leggere","Pianifica i miei soldi"],
  ur:["پڑھیں","پیسوں کا منصوبہ","فارم مدد","زبان مدد","نمبروں کا منصوبہ","مقامی مدد","مطالعے کی جگہ","صرف مقامی · کچھ اپ لوڈ نہیں","پرنٹ / PDF محفوظ کریں","زبان","دستاویز","مطالعے کے کنٹرول","الفاظ","مطالعے کا فونٹ","مطالعے کی مدد","اونچی آواز میں پڑھیں","چلائیں","روکیں","جاری رکھیں","لوڈ ہو رہا ہے","بند کریں","طلبہ اور خاندانوں کے لیے","اسکول کے دستاویزات، واضح انداز میں۔","پڑھنا شروع کریں","میرے پیسوں کا منصوبہ بنائیں"],
  es:["Leer","Plan de dinero","Ayuda con formularios","Ayuda de idioma","Plan de notas","Ayuda local","Espacio de lectura","Solo local · Nada subido","Imprimir / Guardar PDF","Idioma","Documento","Controles de lectura","Palabras","Fuente de lectura","Ayudas de lectura","Leer en voz alta","Reproducir","Pausar","Continuar","Cargando","Detener","Para estudiantes y familias","Documentos escolares, claros.","Empezar a leer","Planificar mi dinero"],
  fr:["Lire","Plan argent","Aide formulaires","Aide langue","Plan notes","Aide locale","Espace de lecture","Local uniquement · Rien envoyé","Imprimer / Enregistrer PDF","Langue","Document","Contrôles de lecture","Mots","Police de lecture","Aides de lecture","Lire à voix haute","Lire","Pause","Reprendre","Chargement","Arrêter","Pour les élèves et les familles","Les documents scolaires, en clair.","Commencer à lire","Planifier mon argent"],
  de:["Lesen","Geldplan","Formularhilfe","Sprachhilfe","Notenplan","Lokale Hilfe","Lesebereich","Nur lokal · Nichts hochgeladen","Drucken / PDF speichern","Sprache","Dokument","Lesesteuerung","Wörter","Leseschrift","Lesehilfen","Vorlesen","Abspielen","Pause","Fortsetzen","Lädt","Stopp","Für Schüler und Familien","Schuldokumente, klar gemacht.","Lesen starten","Mein Geld planen"],
  pt:["Ler","Plano de dinheiro","Ajuda com formulários","Ajuda de idioma","Plano de notas","Ajuda local","Espaço de leitura","Só local · Nada enviado","Imprimir / Guardar PDF","Idioma","Documento","Controlos de leitura","Palavras","Fonte de leitura","Ajudas de leitura","Ler em voz alta","Reproduzir","Pausar","Continuar","A carregar","Parar","Para alunos e famílias","Documentos escolares, claros.","Começar a ler","Planear o meu dinheiro"],
  ar:["اقرأ","خطة المال","مساعدة النماذج","مساعدة اللغة","خطة الدرجات","مساعدة محلية","مساحة القراءة","محلي فقط · لا شيء مرفوع","طباعة / حفظ PDF","اللغة","المستند","أدوات القراءة","الكلمات","خط القراءة","مساعدات القراءة","القراءة بصوت عالٍ","تشغيل","إيقاف مؤقت","استئناف","جارٍ التحميل","إيقاف","للطلاب والعائلات","وثائق المدرسة، بوضوح.","ابدأ القراءة","خطط لمالي"],
  hi:["पढ़ें","पैसे की योजना","फॉर्म मदद","भाषा मदद","ग्रेड योजना","स्थानीय मदद","पढ़ने की जगह","केवल स्थानीय · कुछ अपलोड नहीं","प्रिंट / PDF सहेजें","भाषा","दस्तावेज़","पढ़ने के नियंत्रण","शब्द","पढ़ने का फ़ॉन्ट","पढ़ने की मदद","ज़ोर से पढ़ें","चलाएँ","रोकें","जारी रखें","लोड हो रहा है","बंद करें","छात्रों और परिवारों के लिए","स्कूल के दस्तावेज़, साफ़ समझ में।","पढ़ना शुरू करें","मेरे पैसे की योजना बनाएँ"],
  pa:["ਪੜ੍ਹੋ","ਪੈਸੇ ਦੀ ਯੋਜਨਾ","ਫਾਰਮ ਮਦਦ","ਭਾਸ਼ਾ ਮਦਦ","ਗ੍ਰੇਡ ਯੋਜਨਾ","ਸਥਾਨਕ ਮਦਦ","ਪੜ੍ਹਨ ਦੀ ਥਾਂ","ਸਿਰਫ਼ ਸਥਾਨਕ · ਕੁਝ ਅੱਪਲੋਡ ਨਹੀਂ","ਪ੍ਰਿੰਟ / PDF ਸੰਭਾਲੋ","ਭਾਸ਼ਾ","ਦਸਤਾਵੇਜ਼","ਪੜ੍ਹਨ ਦੇ ਕੰਟਰੋਲ","ਸ਼ਬਦ","ਪੜ੍ਹਨ ਦਾ ਫੌਂਟ","ਪੜ੍ਹਨ ਦੀ ਮਦਦ","ਉੱਚੀ ਪੜ੍ਹੋ","ਚਲਾਓ","ਰੋਕੋ","ਜਾਰੀ ਰੱਖੋ","ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ","ਬੰਦ ਕਰੋ","ਵਿਦਿਆਰਥੀਆਂ ਅਤੇ ਪਰਿਵਾਰਾਂ ਲਈ","ਸਕੂਲ ਦੇ ਦਸਤਾਵੇਜ਼, ਸਾਫ਼ ਸਮਝ ਵਿੱਚ।","ਪੜ੍ਹਨਾ ਸ਼ੁਰੂ ਕਰੋ","ਮੇਰੇ ਪੈਸੇ ਦੀ ਯੋਜਨਾ ਬਣਾਓ"],
  bn:["পড়ুন","টাকার পরিকল্পনা","ফর্ম সাহায্য","ভাষা সাহায্য","গ্রেড পরিকল্পনা","স্থানীয় সাহায্য","পড়ার জায়গা","শুধু স্থানীয় · কিছু আপলোড নয়","ছাপুন / PDF সংরক্ষণ","ভাষা","নথি","পড়ার নিয়ন্ত্রণ","শব্দ","পড়ার ফন্ট","পড়ার সাহায্য","জোরে পড়ুন","চালান","থামান","চালিয়ে যান","লোড হচ্ছে","বন্ধ করুন","শিক্ষার্থী ও পরিবারের জন্য","স্কুলের নথি, সহজ ও স্পষ্ট।","পড়া শুরু করুন","আমার টাকার পরিকল্পনা করুন"],
  "zh-CN":["阅读","资金计划","表格帮助","语言帮助","成绩计划","本地帮助","阅读空间","仅本地 · 未上传","打印 / 保存 PDF","语言","文档","阅读控制","字数","阅读字体","阅读辅助","朗读","播放","暂停","继续","加载中","停止","为学生和家庭而设","学校文件，一看就懂。","开始阅读","规划我的资金"],
  ja:["読む","お金の計画","フォームの助け","言語の助け","成績の計画","地元の助け","読書スペース","ローカルのみ · アップロードなし","印刷 / PDF保存","言語","文書","読書コントロール","単語","読書フォント","読書サポート","読み上げ","再生","一時停止","再開","読み込み中","停止","生徒と家族のために","学校の書類を、わかりやすく。","読み始める","お金の計画を立てる"],
  ko:["읽기","돈 계획","양식 도움","언어 도움","성적 계획","지역 도움","읽기 공간","로컬만 · 업로드 없음","인쇄 / PDF 저장","언어","문서","읽기 설정","단어","읽기 글꼴","읽기 도움","소리 내어 읽기","재생","일시정지","계속","로딩 중","중지","학생과 가족을 위해","학교 문서를 쉽게 이해하게.","읽기 시작","내 돈 계획하기"],
  ru:["Читать","Денежный план","Помощь с формами","Языковая помощь","План оценок","Местная помощь","Пространство чтения","Только локально · Ничего не загружено","Печать / Сохранить PDF","Язык","Документ","Настройки чтения","Слова","Шрифт чтения","Помощь при чтении","Читать вслух","Играть","Пауза","Продолжить","Загрузка","Стоп","Для учеников и семей","Школьные документы — понятно.","Начать читать","Спланировать мои деньги"],
  tr:["Oku","Para planı","Form yardımı","Dil yardımı","Not planı","Yerel yardım","Okuma alanı","Yalnızca yerel · Yükleme yok","Yazdır / PDF kaydet","Dil","Belge","Okuma kontrolleri","Kelimeler","Okuma yazı tipi","Okuma yardımları","Sesli oku","Oynat","Duraklat","Devam et","Yükleniyor","Durdur","Öğrenciler ve aileler için","Okul belgeleri, açık ve net.","Okumaya başla","Paramı planla"],
  nl:["Lezen","Geldplan","Formulierhulp","Taalhulp","Cijferplan","Lokale hulp","Leesruimte","Alleen lokaal · Niets geüpload","Afdrukken / PDF opslaan","Taal","Document","Leesbediening","Woorden","Leeslettertype","Leeshulpen","Voorlezen","Afspelen","Pauzeren","Hervatten","Laden","Stop","Voor leerlingen en gezinnen","Schooldocumenten, duidelijk gemaakt.","Begin met lezen","Plan mijn geld"],
  pl:["Czytaj","Plan pieniędzy","Pomoc z formularzami","Pomoc językowa","Plan ocen","Pomoc lokalna","Przestrzeń czytania","Tylko lokalnie · Nic nie wysłano","Drukuj / Zapisz PDF","Język","Dokument","Sterowanie czytaniem","Słowa","Czcionka czytania","Pomoc w czytaniu","Czytaj na głos","Odtwórz","Pauza","Wznów","Ładowanie","Stop","Dla uczniów i rodzin","Dokumenty szkolne, jasno wyjaśnione.","Zacznij czytać","Zaplanuj moje pieniądze"],
  ro:["Citește","Plan de bani","Ajutor formulare","Ajutor limbă","Plan note","Ajutor local","Spațiu de citire","Doar local · Nimic încărcat","Tipărește / Salvează PDF","Limbă","Document","Controale citire","Cuvinte","Font citire","Ajutoare citire","Citește cu voce tare","Redă","Pauză","Continuă","Se încarcă","Oprește","Pentru elevi și familii","Documente școlare, explicate clar.","Începe să citești","Planifică-mi banii"],
  uk:["Читати","Грошовий план","Допомога з формами","Мовна допомога","План оцінок","Місцева допомога","Простір читання","Лише локально · Нічого не завантажено","Друк / Зберегти PDF","Мова","Документ","Керування читанням","Слова","Шрифт читання","Допомога читання","Читати вголос","Грати","Пауза","Продовжити","Завантаження","Стоп","Для учнів і сімей","Шкільні документи — зрозуміло.","Почати читати","Спланувати мої гроші"],
};
const SKIP = "[data-no-translate],.document-sheet,script,style,[contenteditable='true']";
const originals = new WeakMap<Text, { source: string; applied: string }>();
const attrOriginals = new WeakMap<Element, Map<string, { source: string; applied: string }>>();
// v2: v1 could hold bad MyMemory results (e.g. Punjabi "parents" cached as
// "ਮਾਪੇtoggle child and parent tags"), so the old cache is dropped entirely.
export const TRANSLATION_CACHE_KEY = "clearread-ui-translations-v2";
const cacheKey = TRANSLATION_CACHE_KEY;

// Languages whose normal script is not Latin: a translation for one of these
// that still contains English words is a machine-translation artifact, not a
// real translation (brand names like PDF/GradBuddy are allowed).
const NON_LATIN_LANGS = new Set([
  "ur", "ar", "fa", "he", "ps", "sd", "dv", "ug", "yi", "hi", "pa", "bn",
  "zh-CN", "zh-TW", "ja", "ko", "ru", "uk", "be", "bg", "sr", "mk", "kk",
  "ky", "mn", "tg", "tt", "am", "hy", "ka", "el", "gu", "kn", "ml", "mr",
  "ne", "or", "si", "ta", "te", "as", "sa", "bo", "km", "lo", "my", "th",
]);
const ALLOWED_LATIN = /\b(PDF|ClearRead|GradBuddy|MyMemory|Kokoro|Google|Vercel|WhatsApp|Gmail|email|OK)\b/gi;
const ARTIFACT = /\b(toggle|child and parent|parent tags|click here|dropdown|drop-down|placeholder|aria-label|checkbox|radio button|tooltip|hover|scroll down|cookie|javascript|undefined|translated by|machine translation|please select|no query|query length|mymemory|invalid)\b/i;

/** True when a MyMemory result looks like an artifact and must not be shown or cached. */
export function isBadTranslation(lang: string, text: string): boolean {
  const clean = text.trim();
  if (!clean) return true;
  if (ARTIFACT.test(clean)) return true;
  if (NON_LATIN_LANGS.has(lang)) {
    const withoutBrands = clean.replace(ALLOWED_LATIN, " ");
    // Any remaining English word (3+ letters) in a non-Latin translation is
    // leftover source/UI text, e.g. "ਮਾਪੇtoggle child and parent tags".
    if (/[A-Za-z]{3,}/.test(withoutBrands)) return true;
  }
  return false;
}

function loadCache(): Record<string, string> {
  try { localStorage.removeItem("clearread-ui-translations-v1"); } catch { /* ignore */ }
  let cache: Record<string, string> = {};
  try { cache = JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch { cache = {}; }
  // Purge anything bad that slipped in, so it is re-fetched or falls back.
  for (const key of Object.keys(cache)) {
    const lang = key.split("|")[0];
    if (isBadTranslation(lang, cache[key])) delete cache[key];
  }
  return cache;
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
    if (typeof out === "string" && out.trim() && !isBadTranslation(lang, out)) {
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
  const current = LANGUAGE_OPTIONS.find((o) => o.code === lang) || LANGUAGE_OPTIONS[0];
  const [query, setQuery] = useState(current.label);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const runRef = useRef(0);
  const results = searchLanguages(open && query !== current.label ? query : "");
  const choose = (option: LanguageOption) => {
    setLang(option.code);
    setQuery(option.label);
    setOpen(false);
  };

  useEffect(() => {
    try { localStorage.setItem("clearread-language", lang); } catch { /* ignore */ }
    document.documentElement.lang = lang;
    window.dispatchEvent(new CustomEvent("clearread-language", { detail: lang }));
    document.documentElement.dir = RTL.has(lang) ? "rtl" : "ltr";
    const run = ++runRef.current;
    let applying = false;
    let timer: number | undefined;

    const apply = async () => {
      if (run !== runRef.current) return;
      const cache = loadCache();
      type Job = { get: () => string; set: (v: string) => void; source: string; captured: string };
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
          captured: current,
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
            captured: current,
            get: () => el.getAttribute(attr) || "",
            set: (v) => { map!.set(attr, { source, applied: v }); if (el.getAttribute(attr) !== v) el.setAttribute(attr, v); },
          });
        }
      });

      if (lang === "en") {
        applying = true;
        jobs.forEach((j) => { if (j.get() === j.captured) j.set(j.source.trim()); });
        applying = false;
        setBusy(false);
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
      if (run !== runRef.current) { setBusy(false); return; }
      try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* cache full: ignore */ }
      applying = true;
      jobs.forEach((j) => { if (j.get() === j.captured) j.set(results.get(j.source.trim()) || j.source.trim()); });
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
    <div data-no-translate className="language-picker relative flex shrink-0 items-center gap-1.5 text-xs font-semibold" title="Language">
      <Globe2 size={16} aria-hidden="true" />
      <span className="hidden lg:inline">Language</span>
      <input
        aria-label="Language"
        role="combobox"
        aria-expanded={open}
        aria-controls="clearread-language-list"
        aria-activedescendant={open && results[highlight] ? `clearread-lang-${results[highlight].code}` : undefined}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={query}
        placeholder="Urdu, Italian, Pakistan…"
        onFocus={(e) => { setOpen(true); setHighlight(0); e.target.select(); }}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setHighlight(0); }}
        onBlur={() => window.setTimeout(() => { setOpen(false); setQuery(current.label); }, 180)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setHighlight((h) => Math.min(h + 1, Math.max(results.length - 1, 0))); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); const pick = results[highlight] || results[0]; if (pick) choose(pick); }
          else if (e.key === "Escape") { setOpen(false); setQuery(current.label); }
        }}
        className="language-picker-input h-10 w-[132px] rounded-full border border-input bg-card px-3 text-xs font-semibold text-foreground sm:w-[180px]"
      />
      {open && (
        <ul
          id="clearread-language-list"
          role="listbox"
          className="language-picker-menu absolute end-0 top-full z-50 mt-2 max-h-80 w-72 max-w-[86vw] overflow-y-auto rounded-2xl border border-border bg-card p-1.5 text-start shadow-xl"
        >
          {results.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">No language found. Try Urdu or Italian.</li>}
          {results.map((option, index) => (
            <li key={option.code} id={`clearread-lang-${option.code}`} role="option" aria-selected={option.code === lang}>
              <button
                type="button"
                onPointerDown={(e) => { e.preventDefault(); choose(option); }}
                onMouseEnter={() => setHighlight(index)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-start text-sm ${index === highlight ? "bg-secondary" : ""} ${option.code === lang ? "font-bold" : "font-medium"}`}
              >
                <span>{option.english}</span>
                <span className="text-muted-foreground">{option.native}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {busy && <LoaderCircle size={14} className="animate-spin" aria-label="Translating" />}
    </div>
  );
}
