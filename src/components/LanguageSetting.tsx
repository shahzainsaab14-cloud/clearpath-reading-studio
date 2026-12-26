import { useLayoutEffect, useRef, useState } from "react";
import { Globe2 } from "lucide-react";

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
const CORE_KEYS = ["Read","Money Plan","Form Help","Language Help","Grade Plan","Local Help","Reading workspace","Local only · Nothing uploaded","Print / Save PDF","Language","Document","Reading controls","Words","Reading font","Reading aids","Read aloud","Play","Pause","Resume","Loading","Stop","For students and families","School documents, made clear.","Start reading","Plan my money","Student life, made clear.","ClearStudent helps students read dense school documents in a calm, clear page. It also helps plan education money with GradBuddy, understand forms and language, check grades, and find local help — in 113 languages.","Everything in one place","ClearStudent is not only for reading. Pick what you need: read school documents, plan education money, understand forms and language, check grades, or find local help — in 113 languages.","Read / Continue →","Open a PDF or paste text and read it calmly, with clear type and read-aloud.","Plan education costs, grants and loans, with a real GradBuddy plan for US colleges.","Understand school forms step by step, with the right fields for your country.","Translate school text and learn school words in your language.","See your average and what mark you need to reach your target.","Find free books, study places, food help and questions to ask near you.","Open","Avg. sentence","words","Reading time · 200 WPM","min","Flesch–Kincaid grade","samples","paste","Policies & schedules","Science study notes","Document text","Paste your reading material here…","Open pasted text","Choose a PDF","Reading your PDF…","Text is extracted in your browser. Files never leave your device.","Typography","Font size","Line height","Letter spacing","Max measure","Bionic prefix bolding","Reading focus ruler","English neural voice","First play downloads the voice once, so it may take a little time. After that, it starts faster.","Read aloud is not supported by this browser. All other tools remain available.","Settings apply to Adaptive view. Click any sentence to choose where read aloud begins.","Now reading","Original","Adaptive","Adapted for comfortable reading","Original formatting","Key Dates & Requirements","No key dates or requirements found.","Processed on this device · No account required","Select a sentence to set the speech starting point","Emphasize the start of each word","Move pointer or use ↑ and ↓ keys","Sample · School administration","Sample · Biology study notes","Pasted text · Stored only in this tab","US Clear","US Warm","UK Clear","For students who find reading hard","ClearStudent makes school documents easy to read — for dyslexia, ADHD, tired eyes, or any student who finds reading hard. It also helps with education money, forms, language, grades and local help — in 113 languages.","Pick what you need. Each part is simple: read documents, plan money, understand forms, translate school words, check grades, or find free help near you.","Open a PDF or paste text. Read it calmly, with big clear letters and read-aloud.","See how much studying costs, what free help you can get, and if a loan is safe.","Understand school forms step by step. See what each word means and what documents you need.","Translate school text into your language and learn important school words.","Write your grades. See your average and what grade you need next.","Find free books, study places, food help and discounts near your school."] as const;
// Built-in core UI for main languages; everything else uses free MyMemory + cache.
const CORE: Record<string, string[]> = {
  it:["Leggi","Piano soldi","Aiuto moduli","Aiuto lingua","Piano voti","Aiuto locale","Spazio di lettura","Solo locale · Nulla caricato","Stampa / Salva PDF","Lingua","Documento","Controlli lettura","Parole","Carattere lettura","Aiuti lettura","Leggi ad alta voce","Riproduci","Pausa","Riprendi","Caricamento","Ferma","Per studenti e famiglie","Documenti scolastici, resi chiari.","Inizia a leggere","Pianifica i miei soldi","La vita da studente, resa chiara.","ClearStudent aiuta gli studenti a leggere documenti scolastici difficili in una pagina calma e chiara. Aiuta anche a pianificare i soldi per studiare con GradBuddy, capire moduli e lingua, controllare i voti e trovare aiuto locale — in 113 lingue.","Tutto in un unico posto","ClearStudent non serve solo per leggere. Scegli cosa ti serve: leggere documenti scolastici, pianificare i soldi per studiare, capire moduli e lingua, controllare i voti o trovare aiuto locale — in 113 lingue.","Leggi / Continua →","Apri un PDF o incolla un testo e leggilo con calma, con caratteri chiari e lettura ad alta voce.","Pianifica costi di studio, borse e prestiti, con un vero piano GradBuddy per le università USA.","Capisci i moduli scolastici passo dopo passo, con i campi giusti per il tuo paese.","Traduci testi scolastici e impara le parole della scuola nella tua lingua.","Vedi la tua media e che voto ti serve per raggiungere il tuo obiettivo.","Trova libri gratis, posti per studiare, aiuto per il cibo e domande da fare vicino a te.","Apri","Frase media","parole","Tempo di lettura · 200 PPM","min","Livello Flesch–Kincaid","Esempi","Incolla","Regole e orari","Appunti di scienze","Testo del documento","Incolla qui il testo da leggere…","Apri testo incollato","Scegli un PDF","Lettura del PDF…","Il testo viene estratto nel browser. I file non lasciano mai il tuo dispositivo.","Tipografia","Dimensione carattere","Altezza riga","Spaziatura lettere","Larghezza massima","Grassetto bionico iniziale","Righello di lettura","Voce neurale inglese","La prima riproduzione scarica la voce una volta, quindi può richiedere un po' di tempo. Dopo, parte più veloce.","La lettura ad alta voce non è supportata da questo browser. Tutti gli altri strumenti restano disponibili.","Le impostazioni valgono per la vista Adattiva. Clicca una frase per scegliere da dove inizia la lettura ad alta voce.","Ora stai leggendo","Originale","Adattiva","Adattato per leggere comodo","Formattazione originale","Date importanti e requisiti","Nessuna data importante o requisito trovato.","Elaborato su questo dispositivo · Nessun account necessario","Seleziona una frase per impostare il punto di partenza della voce","Evidenzia l'inizio di ogni parola","Muovi il puntatore o usa i tasti ↑ e ↓","Esempio · Amministrazione scolastica","Esempio · Appunti di biologia","Testo incollato · Salvato solo in questa scheda","USA chiara","USA calda","Regno Unito chiara","Per studenti che trovano difficile leggere","ClearStudent rende i documenti scolastici facili da leggere — per dislessia, ADHD, occhi stanchi o qualsiasi studente che trova difficile leggere. Aiuta anche con soldi per studiare, moduli, lingua, voti e aiuto locale — in 113 lingue.","Scegli cosa ti serve. Ogni parte è semplice: leggi documenti, pianifica i soldi, capisci i moduli, traduci parole scolastiche, controlla i voti o trova aiuto gratuito vicino a te.","Apri un PDF o incolla un testo. Leggilo con calma, con lettere grandi e chiare e lettura ad alta voce.","Vedi quanto costa studiare, quali aiuti gratuiti puoi avere e se un prestito è sicuro.","Capisci i moduli scolastici passo dopo passo. Vedi cosa significa ogni parola e quali documenti servono.","Traduci testi scolastici nella tua lingua e impara parole scolastiche importanti.","Scrivi i tuoi voti. Vedi la tua media e che voto ti serve dopo.","Trova libri gratuiti, posti per studiare, aiuto per il cibo e sconti vicino alla tua scuola."],
  ur:["پڑھیں","پیسوں کا منصوبہ","فارم مدد","زبان مدد","نمبروں کا منصوبہ","مقامی مدد","مطالعے کی جگہ","صرف مقامی · کچھ اپ لوڈ نہیں","پرنٹ / PDF محفوظ کریں","زبان","دستاویز","مطالعے کے کنٹرول","الفاظ","مطالعے کا فونٹ","مطالعے کی مدد","اونچی آواز میں پڑھیں","چلائیں","روکیں","جاری رکھیں","لوڈ ہو رہا ہے","بند کریں","طلبہ اور خاندانوں کے لیے","اسکول کے دستاویزات، واضح انداز میں۔","پڑھنا شروع کریں","میرے پیسوں کا منصوبہ بنائیں","طالب علم کی زندگی، واضح انداز میں۔","ClearStudent طلبہ کو مشکل اسکول دستاویزات پرسکون اور واضح صفحے پر پڑھنے میں مدد کرتا ہے۔ یہ GradBuddy کے ساتھ تعلیم کے پیسوں کا منصوبہ بنانے، فارم اور زبان سمجھنے، نمبر چیک کرنے اور مقامی مدد تلاش کرنے میں بھی مدد کرتا ہے — 113 زبانوں میں۔","سب کچھ ایک ہی جگہ","ClearStudent صرف پڑھنے کے لیے نہیں ہے۔ جو چاہیے چنیں: اسکول دستاویزات پڑھیں، تعلیم کے پیسوں کا منصوبہ بنائیں، فارم اور زبان سمجھیں، نمبر چیک کریں یا مقامی مدد تلاش کریں — 113 زبانوں میں۔","پڑھیں / جاری رکھیں ←","PDF کھولیں یا متن چسپاں کریں اور واضح حروف اور اونچی آواز کے ساتھ پرسکون پڑھیں۔","تعلیمی اخراجات، گرانٹس اور قرضوں کا منصوبہ بنائیں، امریکی کالجوں کے لیے اصل GradBuddy منصوبے کے ساتھ۔","اپنے ملک کے درست خانوں کے ساتھ اسکول فارم قدم بہ قدم سمجھیں۔","اسکول کا متن ترجمہ کریں اور اپنی زبان میں اسکول کے الفاظ سیکھیں۔","اپنی اوسط دیکھیں اور ہدف تک پہنچنے کے لیے درکار نمبر جانیں۔","مفت کتابیں، مطالعے کی جگہیں، کھانے کی مدد اور قریب پوچھنے کے سوالات تلاش کریں۔","کھولیں","اوسط جملہ","الفاظ","پڑھنے کا وقت · 200 الفاظ فی منٹ","منٹ","Flesch–Kincaid درجہ","مثالیں","چسپاں کریں","قواعد اور اوقات","سائنس کے نوٹس","دستاویز کا متن","پڑھنے کا متن یہاں چسپاں کریں…","چسپاں متن کھولیں","PDF منتخب کریں","آپ کا PDF پڑھا جا رہا ہے…","متن آپ کے براؤزر میں نکالا جاتا ہے۔ فائلیں آپ کے آلے سے کبھی نہیں جاتیں۔","حروف کی ترتیب","فونٹ سائز","سطر کی اونچائی","حروف کا فاصلہ","زیادہ سے زیادہ چوڑائی","بایونک ابتدائی بولڈ","پڑھنے کا فوکس رولر","انگریزی نیورل آواز","پہلی بار چلانے پر آواز ایک بار ڈاؤن لوڈ ہوتی ہے، اس لیے تھوڑا وقت لگ سکتا ہے۔ اس کے بعد تیز شروع ہوتی ہے۔","یہ براؤزر اونچی آواز میں پڑھنے کو سپورٹ نہیں کرتا۔ باقی تمام ٹولز دستیاب ہیں۔","ترتیبات Adaptive منظر پر لاگو ہوتی ہیں۔ اونچی آواز کہاں سے شروع ہو، اس کے لیے کوئی جملہ منتخب کریں۔","اب پڑھ رہے ہیں","اصل","موافق","آرام دہ پڑھنے کے لیے موافق","اصل فارمیٹ","اہم تاریخیں اور ضروریات","کوئی اہم تاریخ یا ضرورت نہیں ملی۔","اس آلے پر پروسیس ہوا · اکاؤنٹ ضروری نہیں","آواز کا آغاز مقرر کرنے کے لیے جملہ منتخب کریں","ہر لفظ کے آغاز کو نمایاں کریں","پوائنٹر حرکت دیں یا ↑ اور ↓ کلیدیں استعمال کریں","نمونہ · اسکول انتظامیہ","نمونہ · حیاتیات کے نوٹس","چسپاں متن · صرف اس ٹیب میں محفوظ","امریکی واضح","امریکی گرم","برطانوی واضح","ان طلبہ کے لیے جنہیں پڑھنا مشکل لگتا ہے","ClearStudent اسکول کے دستاویزات پڑھنا آسان بناتا ہے — ڈسلیکسیا، ADHD، تھکی آنکھوں، یا ہر طالب علم کے لیے جسے پڑھنا مشکل لگے۔ یہ تعلیمی پیسوں، فارموں، زبان، نمبروں اور مقامی مدد میں بھی مدد کرتا ہے — 113 زبانوں میں۔","منتخب کریں آپ کو کیا چاہیے۔ ہر حصہ آسان ہے: دستاویزات پڑھیں، پیسوں کا منصوبہ بنائیں، فارم سمجھیں، اسکول کے الفاظ کا ترجمہ کریں، نمبر دیکھیں، یا قریب مفت مدد تلاش کریں۔","PDF کھولیں یا متن چسپاں کریں۔ بڑے واضح حروف اور آواز کے ساتھ آرام سے پڑھیں۔","دیکھیں پڑھائی پر کتنا خرچ آتا ہے، کون سی مفت مدد مل سکتی ہے، اور قرض محفوظ ہے یا نہیں۔","اسکول فارم قدم بہ قدم سمجھیں۔ دیکھیں ہر لفظ کا مطلب اور کون سے دستاویزات چاہئیں۔","اسکول متن اپنی زبان میں ترجمہ کریں اور اہم اسکول الفاظ سیکھیں۔","اپنے نمبر لکھیں۔ اپنی اوسط دیکھیں اور اگلا کون سا نمبر چاہیے۔","اپنے اسکول کے قریب مفت کتابیں، مطالعے کی جگہیں، کھانے کی مدد اور رعایت تلاش کریں۔"],
  es:["Leer","Plan de dinero","Ayuda con formularios","Ayuda de idioma","Plan de notas","Ayuda local","Espacio de lectura","Solo local · Nada subido","Imprimir / Guardar PDF","Idioma","Documento","Controles de lectura","Palabras","Fuente de lectura","Ayudas de lectura","Leer en voz alta","Reproducir","Pausar","Continuar","Cargando","Detener","Para estudiantes y familias","Documentos escolares, claros.","Empezar a leer","Planificar mi dinero","La vida estudiantil, clara.","ClearStudent ayuda a leer documentos escolares difíciles en una página tranquila y clara. También ayuda a planificar el dinero para estudiar con GradBuddy, entender formularios e idioma, revisar notas y encontrar ayuda local, en 113 idiomas.","Todo en un solo lugar","ClearStudent no es solo para leer. Elige lo que necesitas: leer documentos, planificar dinero, entender formularios e idioma, revisar notas o buscar ayuda local, en 113 idiomas.","Leer / Continuar →","Abre un PDF o pega texto y léelo con calma, con letra clara y lectura en voz alta.","Planifica costos, becas y préstamos, con un plan real de GradBuddy para universidades de EE. UU.","Entiende formularios escolares paso a paso, con los campos correctos para tu país.","Traduce textos escolares y aprende palabras de la escuela en tu idioma.","Mira tu promedio y qué nota necesitas para tu objetivo.","Encuentra libros gratis, lugares de estudio, ayuda con comida y preguntas para hacer cerca de ti.","Abrir","Frase media","palabras","Tiempo de lectura · 200 PPM","min","Nivel Flesch–Kincaid","Ejemplos","Pegar","Normas y horarios","Apuntes de ciencias","Texto del documento","Pega aquí tu texto de lectura…","Abrir texto pegado","Elige un PDF","Leyendo tu PDF…","El texto se extrae en tu navegador. Los archivos nunca salen de tu dispositivo.","Tipografía","Tamaño de letra","Altura de línea","Espaciado de letras","Ancho máximo","Negrita biónica inicial","Regla de enfoque de lectura","Voz neuronal en inglés","La primera reproducción descarga la voz una vez, puede tardar un poco. Después empieza más rápido.","Este navegador no admite lectura en voz alta. Las demás herramientas siguen disponibles.","Los ajustes se aplican a la vista Adaptativa. Toca una frase para elegir dónde empieza la lectura en voz alta.","Leyendo ahora","Original","Adaptativa","Adaptado para leer cómodo","Formato original","Fechas clave y requisitos","No se encontraron fechas clave ni requisitos.","Procesado en este dispositivo · Sin cuenta necesaria","Selecciona una frase para fijar el inicio de la voz","Resalta el inicio de cada palabra","Mueve el puntero o usa las teclas ↑ y ↓","Ejemplo · Administración escolar","Ejemplo · Apuntes de biología","Texto pegado · Guardado solo en esta pestaña","EE. UU. clara","EE. UU. cálida","Reino Unido clara","Para estudiantes a los que les cuesta leer","ClearStudent hace fáciles los documentos escolares — para dislexia, TDAH, ojos cansados o cualquier estudiante al que le cueste leer. También ayuda con dinero para estudiar, formularios, idioma, notas y ayuda local — en 113 idiomas.","Elige lo que necesitas. Cada parte es simple: lee documentos, planifica el dinero, entiende formularios, traduce palabras escolares, revisa notas o encuentra ayuda gratuita cerca de ti.","Abre un PDF o pega texto. Léelo con calma, con letras grandes y claras y lectura en voz alta.","Mira cuánto cuesta estudiar, qué ayuda gratuita puedes recibir y si un préstamo es seguro.","Entiende formularios escolares paso a paso. Mira qué significa cada palabra y qué documentos necesitas.","Traduce texto escolar a tu idioma y aprende palabras escolares importantes.","Escribe tus notas. Mira tu promedio y qué nota necesitas después.","Encuentra libros gratis, lugares de estudio, ayuda con comida y descuentos cerca de tu escuela."],
  fr:["Lire","Plan argent","Aide formulaires","Aide langue","Plan notes","Aide locale","Espace de lecture","Local uniquement · Rien envoyé","Imprimer / Enregistrer PDF","Langue","Document","Contrôles de lecture","Mots","Police de lecture","Aides de lecture","Lire à voix haute","Lire","Pause","Reprendre","Chargement","Arrêter","Pour les élèves et les familles","Les documents scolaires, en clair.","Commencer à lire","Planifier mon argent","La vie étudiante, en clair.","ClearStudent aide à lire des documents scolaires difficiles sur une page calme et claire. Il aide aussi à planifier l’argent des études avec GradBuddy, comprendre formulaires et langue, vérifier les notes et trouver de l’aide locale, en 113 langues.","Tout au même endroit","ClearStudent ne sert pas qu’à lire. Choisis ton besoin : lire, planifier l’argent, comprendre formulaires et langue, vérifier les notes ou trouver de l’aide locale, en 113 langues.","Lire / Continuer →","Ouvre un PDF ou colle un texte et lis calmement, avec une police claire et la lecture à voix haute.","Planifie coûts, bourses et prêts, avec un vrai plan GradBuddy pour les universités américaines.","Comprends les formulaires scolaires étape par étape, avec les bons champs pour ton pays.","Traduis des textes scolaires et apprends les mots de l’école dans ta langue.","Vois ta moyenne et la note nécessaire pour ton objectif.","Trouve livres gratuits, lieux d’étude, aide alimentaire et questions à poser près de chez toi.","Ouvrir","Phrase moyenne","mots","Temps de lecture · 200 MPM","min","Niveau Flesch–Kincaid","Exemples","Coller","Règles et horaires","Notes de sciences","Texte du document","Colle ici ton texte à lire…","Ouvrir le texte collé","Choisis un PDF","Lecture de ton PDF…","Le texte est extrait dans ton navigateur. Les fichiers ne quittent jamais ton appareil.","Typographie","Taille de police","Hauteur de ligne","Espacement des lettres","Largeur max","Gras bionique initial","Règle de focus de lecture","Voix neuronale anglaise","La première lecture télécharge la voix une fois, cela peut prendre un peu de temps. Ensuite, ça démarre plus vite.","Ce navigateur ne prend pas en charge la lecture à voix haute. Les autres outils restent disponibles.","Les réglages s'appliquent à la vue Adaptative. Clique une phrase pour choisir où commence la lecture à voix haute.","Lecture en cours","Original","Adaptative","Adapté pour lire confortablement","Mise en forme originale","Dates clés et exigences","Aucune date clé ni exigence trouvée.","Traité sur cet appareil · Aucun compte requis","Sélectionne une phrase pour définir le départ de la voix","Mettre en évidence le début de chaque mot","Déplacez le pointeur ou utilisez les touches ↑ et ↓","Exemple · Administration scolaire","Exemple · Notes de biologie","Texte collé · Conservé uniquement dans cet onglet","É.-U. claire","É.-U. chaleureuse","R.-U. claire","Pour les élèves qui trouvent la lecture difficile","ClearStudent rend les documents scolaires faciles à lire — pour la dyslexie, le TDAH, les yeux fatigués ou tout élève qui trouve la lecture difficile. Il aide aussi pour l'argent des études, les formulaires, la langue, les notes et l'aide locale — en 113 langues.","Choisissez ce qu'il vous faut. Chaque partie est simple : lisez des documents, planifiez l'argent, comprenez les formulaires, traduisez les mots scolaires, vérifiez les notes ou trouvez de l'aide gratuite près de vous.","Ouvrez un PDF ou collez du texte. Lisez calmement, avec de grandes lettres claires et la lecture à voix haute.","Voyez combien coûtent les études, quelle aide gratuite vous pouvez recevoir et si un prêt est sûr.","Comprenez les formulaires scolaires étape par étape. Voyez ce que chaque mot signifie et quels documents il faut.","Traduisez le texte scolaire dans votre langue et apprenez les mots scolaires importants.","Écrivez vos notes. Voyez votre moyenne et la note qu'il vous faut ensuite.","Trouvez des livres gratuits, des lieux d'étude, de l'aide alimentaire et des réductions près de votre école."],
  de:["Lesen","Geldplan","Formularhilfe","Sprachhilfe","Notenplan","Lokale Hilfe","Lesebereich","Nur lokal · Nichts hochgeladen","Drucken / PDF speichern","Sprache","Dokument","Lesesteuerung","Wörter","Leseschrift","Lesehilfen","Vorlesen","Abspielen","Pause","Fortsetzen","Lädt","Stopp","Für Schüler und Familien","Schuldokumente, klar gemacht.","Lesen starten","Mein Geld planen","Studentenleben, klar gemacht.","ClearStudent hilft, schwierige Schuldokumente auf einer ruhigen, klaren Seite zu lesen. Es hilft auch, Bildungsgeld mit GradBuddy zu planen, Formulare und Sprache zu verstehen, Noten zu prüfen und lokale Hilfe zu finden — in 113 Sprachen.","Alles an einem Ort","ClearStudent ist nicht nur zum Lesen. Wähle, was du brauchst: Dokumente lesen, Geld planen, Formulare und Sprache verstehen, Noten prüfen oder lokale Hilfe finden — in 113 Sprachen.","Lesen / Weiter →","Öffne ein PDF oder füge Text ein und lies ruhig, mit klarer Schrift und Vorlesen.","Plane Bildungskosten, Zuschüsse und Kredite, mit echtem GradBuddy-Plan für US-Colleges.","Verstehe Schulformulare Schritt für Schritt, mit den richtigen Feldern für dein Land.","Übersetze Schultexte und lerne Schulwörter in deiner Sprache.","Sieh deinen Durchschnitt und welche Note du für dein Ziel brauchst.","Finde kostenlose Bücher, Lernorte, Essenshilfe und Fragen in deiner Nähe.","Öffnen","Ø Satz","Wörter","Lesezeit · 200 WPM","Min.","Flesch–Kincaid-Stufe","Beispiele","Einfügen","Regeln und Zeiten","Naturwissenschafts-Notizen","Dokumenttext","Füge hier deinen Lesetext ein…","Eingefügten Text öffnen","PDF auswählen","PDF wird gelesen…","Text wird im Browser extrahiert. Dateien verlassen dein Gerät nie.","Typografie","Schriftgröße","Zeilenhöhe","Buchstabenabstand","Max. Breite","Bionische Anfangs-Fettschrift","Lese-Fokuslineal","Englische neuronale Stimme","Beim ersten Abspielen wird die Stimme einmal heruntergeladen, das kann etwas dauern. Danach startet sie schneller.","Vorlesen wird von diesem Browser nicht unterstützt. Alle anderen Werkzeuge bleiben verfügbar.","Einstellungen gelten für die adaptive Ansicht. Klicke einen Satz, um den Start des Vorlesens zu wählen.","Jetzt lesen","Original","Adaptiv","Angepasst für bequemes Lesen","Originalformatierung","Wichtige Daten und Anforderungen","Keine wichtigen Daten oder Anforderungen gefunden.","Auf diesem Gerät verarbeitet · Kein Konto nötig","Wähle einen Satz als Startpunkt der Stimme","Den Anfang jedes Wortes betonen","Zeiger bewegen oder ↑- und ↓-Tasten nutzen","Beispiel · Schulverwaltung","Beispiel · Biologie-Notizen","Eingefügter Text · Nur in diesem Tab gespeichert","USA klar","USA warm","UK klar","Für Schüler, die Lesen schwer finden","ClearStudent macht Schuldokumente leicht lesbar — bei Legasthenie, ADHS, müden Augen oder für jeden Schüler, der Lesen schwer findet. Es hilft auch bei Geld fürs Studium, Formularen, Sprache, Noten und Hilfe vor Ort — in 113 Sprachen.","Wähle, was du brauchst. Jeder Teil ist einfach: Dokumente lesen, Geld planen, Formulare verstehen, Schulwörter übersetzen, Noten prüfen oder kostenlose Hilfe in deiner Nähe finden.","Öffne ein PDF oder füge Text ein. Lies ruhig, mit großen klaren Buchstaben und Vorlesen.","Sieh, wie viel Studieren kostet, welche kostenlose Hilfe du bekommen kannst und ob ein Kredit sicher ist.","Verstehe Schulformulare Schritt für Schritt. Sieh, was jedes Wort bedeutet und welche Dokumente du brauchst.","Übersetze Schultext in deine Sprache und lerne wichtige Schulwörter.","Schreibe deine Noten. Sieh deinen Durchschnitt und welche Note du als Nächstes brauchst.","Finde kostenlose Bücher, Lernorte, Essenshilfe und Rabatte in der Nähe deiner Schule."],
  pt:["Ler","Plano de dinheiro","Ajuda com formulários","Ajuda de idioma","Plano de notas","Ajuda local","Espaço de leitura","Só local · Nada enviado","Imprimir / Guardar PDF","Idioma","Documento","Controlos de leitura","Palavras","Fonte de leitura","Ajudas de leitura","Ler em voz alta","Reproduzir","Pausar","Continuar","A carregar","Parar","Para alunos e famílias","Documentos escolares, claros.","Começar a ler","Planear o meu dinheiro","Vida de estudante, clara.","O ClearStudent ajuda a ler documentos escolares difíceis numa página calma e clara. Também ajuda a planear dinheiro para estudar com GradBuddy, entender formulários e língua, ver notas e encontrar ajuda local, em 113 línguas.","Tudo num só lugar","O ClearStudent não é só para ler. Escolhe o que precisas: ler documentos, planear dinheiro, entender formulários e língua, ver notas ou encontrar ajuda local, em 113 línguas.","Ler / Continuar →","Abre um PDF ou cola texto e lê com calma, com letra clara e leitura em voz alta.","Planeia custos, bolsas e empréstimos, com plano real GradBuddy para universidades dos EUA.","Entende formulários escolares passo a passo, com os campos certos para o teu país.","Traduz textos escolares e aprende palavras da escola na tua língua.","Vê a tua média e que nota precisas para o teu objetivo.","Encontra livros grátis, locais de estudo, ajuda alimentar e perguntas perto de ti.","Abrir","Frase média","palavras","Tempo de leitura · 200 PPM","min","Nível Flesch–Kincaid","Exemplos","Colar","Regras e horários","Notas de ciências","Texto do documento","Cola aqui o teu texto de leitura…","Abrir texto colado","Escolhe um PDF","A ler o teu PDF…","O texto é extraído no navegador. Os ficheiros nunca saem do teu dispositivo.","Tipografia","Tamanho da letra","Altura da linha","Espaçamento de letras","Largura máxima","Negrito biónico inicial","Régua de foco de leitura","Voz neuronal inglesa","A primeira reprodução descarrega a voz uma vez, pode demorar um pouco. Depois começa mais rápido.","Este navegador não suporta leitura em voz alta. Todas as outras ferramentas continuam disponíveis.","As definições aplicam-se à vista Adaptativa. Clica numa frase para escolher onde começa a leitura em voz alta.","A ler agora","Original","Adaptativa","Adaptado para ler com conforto","Formatação original","Datas-chave e requisitos","Nenhuma data-chave ou requisito encontrado.","Processado neste dispositivo · Sem conta necessária","Seleciona uma frase para definir o início da voz","Destacar o início de cada palavra","Mova o ponteiro ou use as teclas ↑ e ↓","Exemplo · Administração escolar","Exemplo · Notas de biologia","Texto colado · Guardado só neste separador","EUA clara","EUA quente","Reino Unido clara","Para alunos que acham ler difícil","O ClearStudent torna os documentos escolares fáceis de ler — para dislexia, TDAH, olhos cansados ou qualquer aluno que ache ler difícil. Também ajuda com dinheiro para estudar, formulários, língua, notas e ajuda local — em 113 línguas.","Escolhe o que precisas. Cada parte é simples: lê documentos, planeia o dinheiro, entende formulários, traduz palavras escolares, vê as notas ou encontra ajuda gratuita perto de ti.","Abre um PDF ou cola texto. Lê com calma, com letras grandes e claras e leitura em voz alta.","Vê quanto custa estudar, que ajuda gratuita podes receber e se um empréstimo é seguro.","Entende formulários escolares passo a passo. Vê o que cada palavra significa e que documentos precisas.","Traduz texto escolar para a tua língua e aprende palavras escolares importantes.","Escreve as tuas notas. Vê a tua média e que nota precisas a seguir.","Encontra livros gratuitos, locais de estudo, ajuda com comida e descontos perto da tua escola."],
  ar:["اقرأ","خطة المال","مساعدة النماذج","مساعدة اللغة","خطة الدرجات","مساعدة محلية","مساحة القراءة","محلي فقط · لا شيء مرفوع","طباعة / حفظ PDF","اللغة","المستند","أدوات القراءة","الكلمات","خط القراءة","مساعدات القراءة","القراءة بصوت عالٍ","تشغيل","إيقاف مؤقت","استئناف","جارٍ التحميل","إيقاف","للطلاب والعائلات","وثائق المدرسة، بوضوح.","ابدأ القراءة","خطط لمالي","حياة الطالب، بوضوح.","يساعد ClearStudent على قراءة وثائق المدرسة الصعبة في صفحة هادئة وواضحة. ويساعد أيضًا على تخطيط مال التعليم مع GradBuddy وفهم النماذج واللغة ومراجعة الدرجات وإيجاد مساعدة محلية، بـ113 لغة.","كل شيء في مكان واحد","ClearStudent ليس للقراءة فقط. اختر ما تحتاجه: قراءة الوثائق، تخطيط المال، فهم النماذج واللغة، مراجعة الدرجات أو إيجاد مساعدة محلية، بـ113 لغة.","اقرأ / تابع ←","افتح PDF أو الصق نصًا واقرأ بهدوء بخط واضح وقراءة بصوت عالٍ.","خطط تكاليف التعليم والمنح والقروض، مع خطة GradBuddy حقيقية لجامعات أمريكا.","افهم نماذج المدرسة خطوة بخطوة، بالحقول الصحيحة لبلدك.","ترجم نصوص المدرسة وتعلم كلمات المدرسة بلغتك.","اعرف معدلك والدرجة التي تحتاجها لهدفك.","ابحث عن كتب مجانية وأماكن دراسة ومساعدة طعام وأسئلة قريبة منك.","افتح","متوسط الجملة","كلمة","وقت القراءة · 200 كلمة/دقيقة","دقيقة","مستوى Flesch–Kincaid","أمثلة","لصق","القواعد والمواعيد","ملاحظات العلوم","نص المستند","الصق نص القراءة هنا…","افتح النص الملصق","اختر PDF","جارٍ قراءة PDF…","يُستخرج النص في متصفحك. الملفات لا تغادر جهازك أبدًا.","الطباعة","حجم الخط","ارتفاع السطر","تباعد الحروف","العرض الأقصى","تغميق البداية البيوني","مسطرة تركيز القراءة","الصوت العصبي الإنجليزي","التشغيل الأول ينزّل الصوت مرة واحدة، فقد يستغرق قليلًا. بعد ذلك يبدأ أسرع.","هذا المتصفح لا يدعم القراءة بصوت عالٍ. كل الأدوات الأخرى متاحة.","الإعدادات تنطبق على العرض التكيفي. انقر أي جملة لاختيار بداية القراءة بصوت عالٍ.","تقرأ الآن","الأصلي","تكيفي","مكيّف لقراءة مريحة","التنسيق الأصلي","التواريخ المهمة والمتطلبات","لم يتم العثور على تواريخ مهمة أو متطلبات.","تتم المعالجة على هذا الجهاز · لا حاجة لحساب","اختر جملة لتحديد بداية الصوت","إبراز بداية كل كلمة","حرّك المؤشر أو استخدم مفتاحي ↑ و ↓","مثال · إدارة المدرسة","مثال · ملاحظات الأحياء","نص ملصق · محفوظ في علامة التبويب هذه فقط","أمريكية واضحة","أمريكية دافئة","بريطانية واضحة","للطلاب الذين يجدون القراءة صعبة","يجعل ClearStudent مستندات المدرسة سهلة القراءة — لعسر القراءة أو ADHD أو العيون المتعبة أو أي طالب يجد القراءة صعبة. ويساعد أيضًا في مال الدراسة والنماذج واللغة والدرجات والمساعدة المحلية — بـ113 لغة.","اختر ما تحتاجه. كل جزء بسيط: اقرأ المستندات، خطط للمال، افهم النماذج، ترجم كلمات المدرسة، تحقق من الدرجات، أو ابحث عن مساعدة مجانية بالقرب منك.","افتح PDF أو الصق نصًا. اقرأ بهدوء، بحروف كبيرة واضحة وقراءة بصوت عالٍ.","انظر كم تكلف الدراسة، وما المساعدة المجانية التي يمكنك الحصول عليها، وما إذا كان القرض آمنًا.","افهم نماذج المدرسة خطوة بخطوة. انظر معنى كل كلمة وما المستندات التي تحتاجها.","ترجم نص المدرسة إلى لغتك وتعلّم كلمات مدرسية مهمة.","اكتب درجاتك. انظر معدلك وما الدرجة التي تحتاجها بعد ذلك.","ابحث عن كتب مجانية وأماكن دراسة ومساعدة طعام وخصومات بالقرب من مدرستك."],
  hi:["पढ़ें","पैसे की योजना","फॉर्म मदद","भाषा मदद","ग्रेड योजना","स्थानीय मदद","पढ़ने की जगह","केवल स्थानीय · कुछ अपलोड नहीं","प्रिंट / PDF सहेजें","भाषा","दस्तावेज़","पढ़ने के नियंत्रण","शब्द","पढ़ने का फ़ॉन्ट","पढ़ने की मदद","ज़ोर से पढ़ें","चलाएँ","रोकें","जारी रखें","लोड हो रहा है","बंद करें","छात्रों और परिवारों के लिए","स्कूल के दस्तावेज़, साफ़ समझ में।","पढ़ना शुरू करें","मेरे पैसे की योजना बनाएँ","छात्र जीवन, साफ़ समझ में।","ClearStudent कठिन स्कूल दस्तावेज़ शांत और साफ़ पेज पर पढ़ने में मदद करता है। यह GradBuddy से पढ़ाई के पैसे की योजना, फ़ॉर्म और भाषा समझने, ग्रेड देखने और स्थानीय मदद खोजने में भी मदद करता है — 113 भाषाओं में।","सब कुछ एक जगह","ClearStudent सिर्फ़ पढ़ने के लिए नहीं है। जो चाहिए चुनें: दस्तावेज़ पढ़ें, पैसे की योजना बनाएँ, फ़ॉर्म और भाषा समझें, ग्रेड देखें या स्थानीय मदद खोजें — 113 भाषाओं में।","पढ़ें / जारी रखें →","PDF खोलें या टेक्स्ट चिपकाएँ और साफ़ अक्षरों व ज़ोर से पढ़ने के साथ शांति से पढ़ें।","पढ़ाई की लागत, अनुदान और ऋण की योजना बनाएँ, अमेरिकी कॉलेजों के लिए असली GradBuddy योजना के साथ।","अपने देश के सही खानों के साथ स्कूल फ़ॉर्म कदम-दर-कदम समझें।","स्कूल टेक्स्ट का अनुवाद करें और अपनी भाषा में स्कूल शब्द सीखें।","अपना औसत देखें और लक्ष्य के लिए ज़रूरी नंबर जानें।","मुफ़्त किताबें, पढ़ने की जगह, खाने की मदद और पास में पूछने के सवाल खोजें।","खोलें","औसत वाक्य","शब्द","पढ़ने का समय · 200 शब्द/मिनट","मिनट","Flesch–Kincaid स्तर","उदाहरण","चिपकाएँ","नियम और समय","विज्ञान नोट्स","दस्तावेज़ का टेक्स्ट","पढ़ने का टेक्स्ट यहाँ चिपकाएँ…","चिपकाया टेक्स्ट खोलें","PDF चुनें","आपका PDF पढ़ा जा रहा है…","टेक्स्ट आपके ब्राउज़र में निकाला जाता है। फ़ाइलें आपके डिवाइस से कभी बाहर नहीं जातीं।","टाइपोग्राफी","फ़ॉन्ट आकार","लाइन की ऊँचाई","अक्षरों का अंतर","अधिकतम चौड़ाई","बायोनिक शुरुआती बोल्ड","पढ़ने की फोकस रूलर","अंग्रेज़ी न्यूरल आवाज़","पहली बार चलाने पर आवाज़ एक बार डाउनलोड होती है, इसलिए थोड़ा समय लग सकता है। उसके बाद तेज़ शुरू होती है।","यह ब्राउज़र ज़ोर से पढ़ने का समर्थन नहीं करता। बाकी सभी टूल उपलब्ध हैं।","सेटिंग Adaptive व्यू पर लागू होती हैं। ज़ोर से पढ़ना कहाँ से शुरू हो, इसके लिए कोई वाक्य चुनें।","अभी पढ़ रहे हैं","मूल","अनुकूल","आराम से पढ़ने के लिए अनुकूलित","मूल फ़ॉर्मेटिंग","मुख्य तारीखें और आवश्यकताएँ","कोई मुख्य तारीख या आवश्यकता नहीं मिली।","इस डिवाइस पर प्रोसेस हुआ · खाता ज़रूरी नहीं","आवाज़ का शुरुआती बिंदु तय करने के लिए वाक्य चुनें","हर शब्द की शुरुआत को उभारें","पॉइंटर हिलाएँ या ↑ और ↓ कुंजियाँ उपयोग करें","नमूना · स्कूल प्रशासन","नमूना · जीवविज्ञान नोट्स","चिपकाया पाठ · केवल इस टैब में सहेजा","अमेरिकी स्पष्ट","अमेरिकी गर्म","ब्रिटिश स्पष्ट","उन छात्रों के लिए जिन्हें पढ़ना कठिन लगता है","ClearStudent स्कूल दस्तावेज़ पढ़ना आसान बनाता है — डिस्लेक्सिया, ADHD, थकी आँखों, या हर उस छात्र के लिए जिसे पढ़ना कठिन लगता है। यह पढ़ाई के पैसे, फ़ॉर्म, भाषा, ग्रेड और स्थानीय मदद में भी सहायता करता है — 113 भाषाओं में।","चुनें आपको क्या चाहिए। हर भाग सरल है: दस्तावेज़ पढ़ें, पैसे की योजना बनाएँ, फ़ॉर्म समझें, स्कूल शब्दों का अनुवाद करें, ग्रेड देखें, या पास में मुफ़्त मदद खोजें।","PDF खोलें या पाठ चिपकाएँ। बड़े स्पष्ट अक्षरों और ज़ोर से पढ़ने के साथ शांति से पढ़ें।","देखें पढ़ाई में कितना खर्च आता है, कौन-सी मुफ़्त मदद मिल सकती है, और ऋण सुरक्षित है या नहीं।","स्कूल फ़ॉर्म कदम-दर-कदम समझें। देखें हर शब्द का अर्थ और कौन-से दस्तावेज़ चाहिए।","स्कूल पाठ अपनी भाषा में अनुवाद करें और महत्वपूर्ण स्कूल शब्द सीखें।","अपने ग्रेड लिखें। अपना औसत देखें और अगला कौन-सा ग्रेड चाहिए।","अपने स्कूल के पास मुफ़्त किताबें, अध्ययन स्थान, भोजन सहायता और छूट खोजें।"],
  pa:["ਪੜ੍ਹੋ","ਪੈਸੇ ਦੀ ਯੋਜਨਾ","ਫਾਰਮ ਮਦਦ","ਭਾਸ਼ਾ ਮਦਦ","ਗ੍ਰੇਡ ਯੋਜਨਾ","ਸਥਾਨਕ ਮਦਦ","ਪੜ੍ਹਨ ਦੀ ਥਾਂ","ਸਿਰਫ਼ ਸਥਾਨਕ · ਕੁਝ ਅੱਪਲੋਡ ਨਹੀਂ","ਪ੍ਰਿੰਟ / PDF ਸੰਭਾਲੋ","ਭਾਸ਼ਾ","ਦਸਤਾਵੇਜ਼","ਪੜ੍ਹਨ ਦੇ ਕੰਟਰੋਲ","ਸ਼ਬਦ","ਪੜ੍ਹਨ ਦਾ ਫੌਂਟ","ਪੜ੍ਹਨ ਦੀ ਮਦਦ","ਉੱਚੀ ਪੜ੍ਹੋ","ਚਲਾਓ","ਰੋਕੋ","ਜਾਰੀ ਰੱਖੋ","ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ","ਬੰਦ ਕਰੋ","ਵਿਦਿਆਰਥੀਆਂ ਅਤੇ ਪਰਿਵਾਰਾਂ ਲਈ","ਸਕੂਲ ਦੇ ਦਸਤਾਵੇਜ਼, ਸਾਫ਼ ਸਮਝ ਵਿੱਚ।","ਪੜ੍ਹਨਾ ਸ਼ੁਰੂ ਕਰੋ","ਮੇਰੇ ਪੈਸੇ ਦੀ ਯੋਜਨਾ ਬਣਾਓ","ਵਿਦਿਆਰਥੀ ਜੀਵਨ, ਸਾਫ਼ ਸਮਝ ਵਿੱਚ।","ClearStudent ਔਖੇ ਸਕੂਲ ਦਸਤਾਵੇਜ਼ ਸ਼ਾਂਤ ਅਤੇ ਸਾਫ਼ ਪੰਨੇ ’ਤੇ ਪੜ੍ਹਨ ਵਿੱਚ ਮਦਦ ਕਰਦਾ ਹੈ। ਇਹ GradBuddy ਨਾਲ ਪੜ੍ਹਾਈ ਦੇ ਪੈਸੇ ਦੀ ਯੋਜਨਾ, ਫਾਰਮ ਅਤੇ ਭਾਸ਼ਾ ਸਮਝਣ, ਗ੍ਰੇਡ ਵੇਖਣ ਅਤੇ ਸਥਾਨਕ ਮਦਦ ਲੱਭਣ ਵਿੱਚ ਵੀ ਮਦਦ ਕਰਦਾ ਹੈ — 113 ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ।","ਸਭ ਕੁਝ ਇੱਕ ਥਾਂ","ClearStudent ਸਿਰਫ਼ ਪੜ੍ਹਨ ਲਈ ਨਹੀਂ ਹੈ। ਜੋ ਚਾਹੀਦਾ ਹੈ ਚੁਣੋ: ਦਸਤਾਵੇਜ਼ ਪੜ੍ਹੋ, ਪੈਸੇ ਦੀ ਯੋਜਨਾ ਬਣਾਓ, ਫਾਰਮ ਅਤੇ ਭਾਸ਼ਾ ਸਮਝੋ, ਗ੍ਰੇਡ ਵੇਖੋ ਜਾਂ ਸਥਾਨਕ ਮਦਦ ਲੱਭੋ — 113 ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ।","ਪੜ੍ਹੋ / ਜਾਰੀ ਰੱਖੋ →","PDF ਖੋਲ੍ਹੋ ਜਾਂ ਟੈਕਸਟ ਚਿਪਕਾਓ ਅਤੇ ਸਾਫ਼ ਅੱਖਰਾਂ ਤੇ ਉੱਚੀ ਪੜ੍ਹਨ ਨਾਲ ਸ਼ਾਂਤੀ ਨਾਲ ਪੜ੍ਹੋ।","ਪੜ੍ਹਾਈ ਦੇ ਖਰਚੇ, ਗ੍ਰਾਂਟਾਂ ਅਤੇ ਕਰਜ਼ਿਆਂ ਦੀ ਯੋਜਨਾ ਬਣਾਓ, ਅਮਰੀਕੀ ਕਾਲਜਾਂ ਲਈ ਅਸਲ GradBuddy ਯੋਜਨਾ ਨਾਲ।","ਆਪਣੇ ਦੇਸ਼ ਦੇ ਸਹੀ ਖਾਨਿਆਂ ਨਾਲ ਸਕੂਲ ਫਾਰਮ ਕਦਮ-ਦਰ-ਕਦਮ ਸਮਝੋ।","ਸਕੂਲ ਟੈਕਸਟ ਦਾ ਅਨੁਵਾਦ ਕਰੋ ਅਤੇ ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਸਕੂਲ ਸ਼ਬਦ ਸਿੱਖੋ।","ਆਪਣੀ ਔਸਤ ਵੇਖੋ ਅਤੇ ਟੀਚੇ ਲਈ ਲੋੜੀਂਦਾ ਨੰਬਰ ਜਾਣੋ।","ਮੁਫ਼ਤ ਕਿਤਾਬਾਂ, ਪੜ੍ਹਨ ਦੀਆਂ ਥਾਵਾਂ, ਖਾਣੇ ਦੀ ਮਦਦ ਅਤੇ ਨੇੜੇ ਪੁੱਛਣ ਵਾਲੇ ਸਵਾਲ ਲੱਭੋ।","ਖੋਲ੍ਹੋ","ਔਸਤ ਵਾਕ","ਸ਼ਬਦ","ਪੜ੍ਹਨ ਦਾ ਸਮਾਂ · 200 ਸ਼ਬਦ/ਮਿੰਟ","ਮਿੰਟ","Flesch–Kincaid ਪੱਧਰ","ਉਦਾਹਰਣਾਂ","ਚਿਪਕਾਓ","ਨਿਯਮ ਅਤੇ ਸਮਾਂ","ਵਿਗਿਆਨ ਨੋਟਸ","ਦਸਤਾਵੇਜ਼ ਦਾ ਟੈਕਸਟ","ਪੜ੍ਹਨ ਵਾਲਾ ਟੈਕਸਟ ਇੱਥੇ ਚਿਪਕਾਓ…","ਚਿਪਕਾਇਆ ਟੈਕਸਟ ਖੋਲ੍ਹੋ","PDF ਚੁਣੋ","ਤੁਹਾਡਾ PDF ਪੜ੍ਹਿਆ ਜਾ ਰਿਹਾ ਹੈ…","ਟੈਕਸਟ ਤੁਹਾਡੇ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਕੱਢਿਆ ਜਾਂਦਾ ਹੈ। ਫਾਈਲਾਂ ਤੁਹਾਡੇ ਡਿਵਾਈਸ ਤੋਂ ਕਦੇ ਬਾਹਰ ਨਹੀਂ ਜਾਂਦੀਆਂ।","ਟਾਈਪੋਗ੍ਰਾਫੀ","ਫੌਂਟ ਆਕਾਰ","ਲਾਈਨ ਦੀ ਉਚਾਈ","ਅੱਖਰਾਂ ਦਾ ਫਾਸਲਾ","ਵੱਧ ਤੋਂ ਵੱਧ ਚੌੜਾਈ","ਬਾਇਓਨਿਕ ਸ਼ੁਰੂਆਤੀ ਬੋਲਡ","ਪੜ੍ਹਨ ਦੀ ਫੋਕਸ ਰੂਲਰ","ਅੰਗਰੇਜ਼ੀ ਨਿਊਰਲ ਆਵਾਜ਼","ਪਹਿਲੀ ਵਾਰ ਚਲਾਉਣ ’ਤੇ ਆਵਾਜ਼ ਇੱਕ ਵਾਰ ਡਾਊਨਲੋਡ ਹੁੰਦੀ ਹੈ, ਇਸ ਲਈ ਥੋੜ੍ਹਾ ਸਮਾਂ ਲੱਗ ਸਕਦਾ ਹੈ। ਉਸ ਤੋਂ ਬਾਅਦ ਤੇਜ਼ ਸ਼ੁਰੂ ਹੁੰਦੀ ਹੈ।","ਇਹ ਬ੍ਰਾਊਜ਼ਰ ਉੱਚੀ ਪੜ੍ਹਨ ਦਾ ਸਮਰਥਨ ਨਹੀਂ ਕਰਦਾ। ਬਾਕੀ ਸਾਰੇ ਟੂਲ ਉਪਲਬਧ ਹਨ।","ਸੈਟਿੰਗਾਂ Adaptive ਦ੍ਰਿਸ਼ ’ਤੇ ਲਾਗੂ ਹੁੰਦੀਆਂ ਹਨ। ਉੱਚੀ ਪੜ੍ਹਨਾ ਕਿੱਥੋਂ ਸ਼ੁਰੂ ਹੋਵੇ, ਇਸ ਲਈ ਕੋਈ ਵਾਕ ਚੁਣੋ।","ਹੁਣ ਪੜ੍ਹ ਰਹੇ ਹੋ","ਅਸਲ","ਅਨੁਕੂਲ","ਆਰਾਮ ਨਾਲ ਪੜ੍ਹਨ ਲਈ ਅਨੁਕੂਲ","ਅਸਲ ਫਾਰਮੈਟਿੰਗ","ਮੁੱਖ ਤਾਰੀਖਾਂ ਅਤੇ ਲੋੜਾਂ","ਕੋਈ ਮੁੱਖ ਤਾਰੀਖ ਜਾਂ ਲੋੜ ਨਹੀਂ ਮਿਲੀ।","ਇਸ ਡਿਵਾਈਸ ’ਤੇ ਪ੍ਰੋਸੈਸ ਹੋਇਆ · ਖਾਤਾ ਲੋੜੀਂਦਾ ਨਹੀਂ","ਆਵਾਜ਼ ਦਾ ਸ਼ੁਰੂਆਤੀ ਬਿੰਦੂ ਤੈਅ ਕਰਨ ਲਈ ਵਾਕ ਚੁਣੋ","ਹਰ ਸ਼ਬਦ ਦੀ ਸ਼ੁਰੂਆਤ ਨੂੰ ਉਭਾਰੋ","ਪੁਆਇੰਟਰ ਹਿਲਾਓ ਜਾਂ ↑ ਅਤੇ ↓ ਕੁੰਜੀਆਂ ਵਰਤੋ","ਨਮੂਨਾ · ਸਕੂਲ ਪ੍ਰਬੰਧਨ","ਨਮੂਨਾ · ਜੀਵ ਵਿਗਿਆਨ ਨੋਟਸ","ਚਿਪਕਾਇਆ ਪਾਠ · ਸਿਰਫ਼ ਇਸ ਟੈਬ ਵਿੱਚ ਸੰਭਾਲਿਆ","ਅਮਰੀਕੀ ਸਾਫ਼","ਅਮਰੀਕੀ ਗਰਮ","ਬ੍ਰਿਟਿਸ਼ ਸਾਫ਼","ਉਨ੍ਹਾਂ ਵਿਦਿਆਰਥੀਆਂ ਲਈ ਜਿਨ੍ਹਾਂ ਨੂੰ ਪੜ੍ਹਨਾ ਔਖਾ ਲੱਗਦਾ ਹੈ","ClearStudent ਸਕੂਲ ਦਸਤਾਵੇਜ਼ ਪੜ੍ਹਨਾ ਸੌਖਾ ਬਣਾਉਂਦਾ ਹੈ — ਡਿਸਲੈਕਸੀਆ, ADHD, ਥੱਕੀਆਂ ਅੱਖਾਂ, ਜਾਂ ਹਰ ਵਿਦਿਆਰਥੀ ਲਈ ਜਿਸ ਨੂੰ ਪੜ੍ਹਨਾ ਔਖਾ ਲੱਗੇ। ਇਹ ਪੜ੍ਹਾਈ ਦੇ ਪੈਸਿਆਂ, ਫਾਰਮਾਂ, ਭਾਸ਼ਾ, ਨੰਬਰਾਂ ਅਤੇ ਸਥਾਨਕ ਮਦਦ ਵਿੱਚ ਵੀ ਮਦਦ ਕਰਦਾ ਹੈ — 113 ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ।","ਚੁਣੋ ਤੁਹਾਨੂੰ ਕੀ ਚਾਹੀਦਾ ਹੈ। ਹਰ ਹਿੱਸਾ ਸੌਖਾ ਹੈ: ਦਸਤਾਵੇਜ਼ ਪੜ੍ਹੋ, ਪੈਸਿਆਂ ਦੀ ਯੋਜਨਾ ਬਣਾਓ, ਫਾਰਮ ਸਮਝੋ, ਸਕੂਲ ਸ਼ਬਦਾਂ ਦਾ ਅਨੁਵਾਦ ਕਰੋ, ਨੰਬਰ ਦੇਖੋ, ਜਾਂ ਨੇੜੇ ਮੁਫ਼ਤ ਮਦਦ ਲੱਭੋ।","PDF ਖੋਲ੍ਹੋ ਜਾਂ ਪਾਠ ਚਿਪਕਾਓ। ਵੱਡੇ ਸਾਫ਼ ਅੱਖਰਾਂ ਅਤੇ ਉੱਚੀ ਪੜ੍ਹਨ ਨਾਲ ਸ਼ਾਂਤੀ ਨਾਲ ਪੜ੍ਹੋ।","ਦੇਖੋ ਪੜ੍ਹਾਈ ਉੱਤੇ ਕਿੰਨਾ ਖਰਚ ਆਉਂਦਾ ਹੈ, ਕਿਹੜੀ ਮੁਫ਼ਤ ਮਦਦ ਮਿਲ ਸਕਦੀ ਹੈ, ਅਤੇ ਕਰਜ਼ਾ ਸੁਰੱਖਿਅਤ ਹੈ ਜਾਂ ਨਹੀਂ।","ਸਕੂਲ ਫਾਰਮ ਕਦਮ-ਦਰ-ਕਦਮ ਸਮਝੋ। ਦੇਖੋ ਹਰ ਸ਼ਬਦ ਦਾ ਮਤਲਬ ਅਤੇ ਕਿਹੜੇ ਦਸਤਾਵੇਜ਼ ਚਾਹੀਦੇ ਹਨ।","ਸਕੂਲ ਪਾਠ ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਅਨੁਵਾਦ ਕਰੋ ਅਤੇ ਮਹੱਤਵਪੂਰਨ ਸਕੂਲ ਸ਼ਬਦ ਸਿੱਖੋ।","ਆਪਣੇ ਨੰਬਰ ਲਿਖੋ। ਆਪਣੀ ਔਸਤ ਦੇਖੋ ਅਤੇ ਅਗਲਾ ਕਿਹੜਾ ਨੰਬਰ ਚਾਹੀਦਾ ਹੈ।","ਆਪਣੇ ਸਕੂਲ ਦੇ ਨੇੜੇ ਮੁਫ਼ਤ ਕਿਤਾਬਾਂ, ਪੜ੍ਹਨ ਦੀਆਂ ਥਾਵਾਂ, ਖਾਣੇ ਦੀ ਮਦਦ ਅਤੇ ਛੋਟਾਂ ਲੱਭੋ।"],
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
const ALLOWED_LATIN = /\b(PDF|ClearStudent|GradBuddy|MyMemory|Kokoro|Google|Vercel|WhatsApp|Gmail|email|OK)\b/gi;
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

const EXTRA: Record<string, Record<string,string>> = {
es:{"English for now": "Inglés por ahora", "Privacy: your pasted text is sent to MyMemory only after you press Translate. Do not paste passwords or private documents. Free use has a daily limit.": "Privacidad: tu texto pegado se envía a MyMemory solo después de pulsar Traducir. No pegues contraseñas ni documentos privados. El uso gratuito tiene un límite diario.", "National ID number if asked": "Número de documento nacional si lo piden", "Open →": "Abrir →", "Economics": "Economía", "Student help": "Ayuda para estudiantes", "Two ways:": "Dos formas:", "Your numbers": "Tus números", "Simple result": "Resultado simple", "Total cost": "Costo total", "Grants + family": "Becas + familia", "Money still needed": "Dinero que aún falta", "Loan monthly payment": "Pago mensual del préstamo", "Education cost inputs": "Datos del costo de estudiar", "Tuition and fees each year": "Matrícula y tasas cada año", "Living, books and transport each year": "Vivienda, libros y transporte cada año", "Grants and scholarships each year": "Becas y ayudas cada año", "Family can pay each year": "La familia puede pagar cada año", "Loan you may take": "Préstamo que podrías tomar", "Loan interest": "Interés del préstamo", "Years to repay loan": "Años para pagar el préstamo", "Free help checklist": "Lista de ayuda gratuita", "Ask the school office about fee discounts and payment in parts.": "Pregunta en secretaría por descuentos y pago en partes.", "Search scholarships for your city, region, school and family income.": "Busca becas para tu ciudad, región, escuela e ingresos familiares.", "Ask about free or cheaper books, transport pass and school meals.": "Pregunta por libros gratis o baratos, abono de transporte y comedor.", "Check deadlines and documents for every grant.": "Revisa fechas límite y documentos de cada ayuda.", "Ask a teacher or school counsellor to check your plan.": "Pide a un profesor o consejero que revise tu plan.", "Before any loan": "Antes de cualquier préstamo", "Write the total you must repay, not only the monthly payment.": "Escribe el total que debes pagar, no solo la cuota mensual.", "Check interest, fees and what happens if you pay late.": "Revisa intereses, gastos y qué pasa si pagas tarde.", "Compare at least two options.": "Compara al menos dos opciones.", "Do not sign under pressure. Take the paper home and read it in ClearStudent.": "No firmes bajo presión. Lleva el papel a casa y léelo en ClearStudent.", "Good plan: grants and family money cover the full cost. Keep checking free help every year.": "Buen plan: becas y familia cubren todo el costo. Sigue buscando ayuda gratis cada año.", "Possible plan: the loan covers the gap. Check the monthly payment is safe before you sign.": "Plan posible: el préstamo cubre lo que falta. Revisa que la cuota sea segura antes de firmar.", "Real GradBuddy plan (US colleges)": "Plan real GradBuddy (universidades de EE. UU.)", "GradBuddy student loan plan": "Plan de préstamo estudiantil GradBuddy", "College name or ID": "Nombre de universidad o ID", "Major": "Carrera", "US state": "Estado de EE. UU.", "Family income each year": "Ingresos familiares cada año", "Family can pay each year (optional)": "La familia puede pagar cada año (opcional)", "Student work can pay each year (optional)": "Trabajo del estudiante cada año (opcional)", "Making your GradBuddy plan…": "Creando tu plan GradBuddy…", "Get GradBuddy Plan": "Obtener plan GradBuddy", "This can take a few seconds. GradBuddy is solving the loan plan.": "Puede tardar unos segundos. GradBuddy está calculando el plan.", "Estimated cost each year": "Costo estimado cada año", "Estimated grants each year": "Becas estimadas cada año", "Total borrowed": "Total prestado", "Suggested monthly payment": "Pago mensual sugerido", "Open my full GradBuddy plan": "Abrir mi plan GradBuddy completo", "Privacy:": "Privacidad:", "Copy": "Copiar", "Copied": "Copiado", "Form type": "Tipo de formulario", "Showing form help for": "Ayuda con formularios para", "Follow my language country again": "Seguir otra vez el país de mi idioma", "What the words mean": "Qué significan las palabras", "Documents to prepare": "Documentos para preparar", "Copy sentence": "Copiar frase", "Copy this sentence to ask for help": "Copia esta frase para pedir ayuda", "Copy this Italian sentence": "Copia esta frase en italiano", "Search country…": "Buscar país…", "Search country": "Buscar país", "No country found. Try Pakistan, Italy or Spain.": "País no encontrado. Prueba Pakistán, Italia o España.", "Understand school forms step by step. Choose your country first, so you only see fields and documents for that country, then prepare documents and copy a simple sentence to ask for help.": "Entiende formularios escolares paso a paso. Elige primero tu país, así solo ves campos y documentos de ese país, prepara documentos y copia una frase simple para pedir ayuda.", "Italian words like codice fiscale appear only because Italy is selected.": "Palabras italianas como codice fiscale aparecen solo porque Italia está seleccionada.", "Italy-only words and documents are hidden. This is a general checklist, not legal advice — the school office decides what it really needs.": "Palabras y documentos solo de Italia están ocultos. Es una lista general, no consejo legal: la secretaría decide qué necesita de verdad.", "Read the deadline first.": "Lee primero la fecha límite.", "Fill names and numbers slowly.": "Completa nombres y números despacio.", "Check every document is attached.": "Revisa que cada documento esté adjunto.", "Take a photo/copy before you send it.": "Haz una foto/copia antes de enviarlo.", "School enrolment / school office form": "Formulario de matrícula / secretaría", "Scholarship / free help form": "Formulario de beca / ayuda gratuita", "Absence / late arrival note": "Nota de ausencia / llegada tarde", "Student first name and family name.": "Nombre y apellido del estudiante.", "Student first name and family name, exactly as on the ID document.": "Nombre y apellido, exactamente como en el documento.", "Full name": "Nombre completo", "Home address": "Dirección de casa", "Home address where the student officially lives.": "Dirección donde vive oficialmente el estudiante.", "Address where the student lives now.": "Dirección donde vive ahora el estudiante.", "Parent / guardian": "Padre / tutor", "Parent or legal guardian who signs.": "Padre o tutor legal que firma.", "Parent/guardian signature.": "Firma del padre/tutor.", "Signature": "Firma", "Signature. A parent/guardian signs if the student is under 18.": "Firma. Firma un padre/tutor si el estudiante es menor de 18.", "Date of birth": "Fecha de nacimiento", "Day, month and year the student was born.": "Día, mes y año en que nació el estudiante.", "Deadline": "Fecha límite", "Deadline. Send the form before this date.": "Fecha límite. Envía el formulario antes de esta fecha.", "Send the form before this date.": "Envía el formulario antes de esta fecha.", "Attachments": "Adjuntos", "Extra documents you must attach.": "Documentos extra que debes adjuntar.", "Bank details": "Datos bancarios", "Bank account code for payment. Check every number slowly.": "Código de cuenta para pago. Revisa cada número despacio.", "Account details for payment. Check every number slowly and only give them to the official office.": "Datos de cuenta para pago. Revisa cada número despacio y dalos solo a la oficina oficial.", "Family income proof": "Prueba de ingresos familiares", "A document that shows family income, if the grant asks for it.": "Documento que muestra ingresos familiares, si la ayuda lo pide.", "Family income document used for many discounts and grants in Italy.": "Documento de ingresos usado para muchos descuentos y ayudas en Italia.", "A signed statement that your information is true.": "Declaración firmada de que tu información es verdadera.", "Italian tax code. Copy it exactly from the card/document.": "Código fiscal italiano. Cópialo exactamente de la tarjeta/documento.", "Student ID or passport": "Documento o pasaporte del estudiante", "Student ID or passport if asked": "Documento o pasaporte si lo piden", "Student ID": "Documento del estudiante", "Parent/guardian ID": "Documento del padre/tutor", "Proof of address if asked": "Prueba de dirección si la piden", "Previous school report if asked": "Informe escolar anterior si lo piden", "ISEE document": "Documento ISEE", "Student ID and codice fiscale": "Documento y codice fiscale", "School enrolment proof": "Prueba de matrícula", "Grades/report if asked": "Notas/informe si lo piden", "Bank IBAN if payment is by bank": "IBAN si el pago es por banco", "Family income proof if asked": "Prueba de ingresos si la piden", "Signed note": "Nota firmada", "Doctor certificate if asked": "Certificado médico si lo piden", "Doctor certificate, only if the school asks for it.": "Certificado médico, solo si la escuela lo pide.", "Medical certificate, only if the school asks for it.": "Certificado médico, solo si la escuela lo pide.", "Doctor note": "Nota del médico", "Doctor note if asked": "Nota del médico si la piden", "Parent signature": "Firma del padre/madre", "Student school diary/register if your school uses one": "Diario/registro escolar si tu escuela lo usa", "Date": "Fecha", "Reason": "Motivo", "Short true reason, for example illness or family reason.": "Motivo corto y verdadero, por ejemplo enfermedad o familia.", "The day of absence or late arrival.": "Día de ausencia o llegada tarde.", "National ID number": "Número de documento nacional", "Only write an ID number if the official form asks for it. Copy it exactly from the document.": "Escribe un número de documento solo si el formulario oficial lo pide. Cópialo exactamente.", "School text": "Texto escolar", "Translate from": "Traducir desde", "Translate to": "Traducir a", "Translate from language": "Traducir desde idioma", "Translate to language": "Traducir a idioma", "Translate": "Traducir", "Translation": "Traducción", "Translating…": "Traduciendo…", "Paste school text here…": "Pega texto escolar aquí…", "Paste school text first.": "Pega primero texto escolar.", "Your translation will appear here.": "Tu traducción aparecerá aquí.", "Copy translation": "Copiar traducción", "School words found": "Palabras escolares encontradas", "School-word glossary": "Glosario de palabras escolares", "Showing school words for": "Mostrando palabras escolares para", ". This country is shared with Form Help.": ". Este país se comparte con Ayuda formularios.", "Translator did not answer": "El traductor no respondió", "Translator limit or error": "Límite o error del traductor", "Done. Check important dates and numbers with the school office.": "Listo. Revisa fechas y números importantes con secretaría.", "Your grades": "Tus notas", "Your plan": "Tu plan", "Grades counted:": "Notas contadas:", "Average now:": "Promedio ahora:", "Target:": "Objetivo:", "Target average": "Promedio objetivo", "Future grades count": "Cantidad de notas futuras", "Use school grades from 0 to 10. See your average now and what grade you need next.": "Usa notas escolares de 0 a 10. Mira tu promedio ahora y qué nota necesitas después.", "Write your grades first, for example: 6, 7, 5, 8.": "Escribe primero tus notas, por ejemplo: 6, 7, 5, 8.", "You already reached the target average. Keep your grades steady.": "Ya alcanzaste el promedio objetivo. Mantén tus notas.", "Search near you": "Buscar cerca de ti", "What do you need?": "¿Qué necesitas?", "Free school books": "Libros escolares gratis", "Free study place / library": "Lugar de estudio gratis / biblioteca", "School meals help": "Ayuda comedor escolar", "Transport discount": "Descuento transporte", "Scholarship / Comune help": "Beca / ayuda del Comune", "City or school area": "Ciudad o zona escolar", "Search real local help": "Buscar ayuda local real", "Places to ask": "Lugares para preguntar", "School office (segreteria)": "Secretaría escolar (segreteria)", "School library and public library": "Biblioteca escolar y pública", "Comune social services / education office": "Servicios sociales / educación del Comune", "Teacher or school counsellor": "Profesor o consejero escolar", "Local charity or community centre": "Caridad local o centro comunitario", "Copy question": "Copiar pregunta", "Italian questions to copy": "Preguntas en italiano para copiar", "Find real help near your school without fake listings. ClearStudent makes a safe search and gives you questions to ask the school office, library or Comune.": "Encuentra ayuda real cerca de tu escuela sin listas falsas. ClearStudent hace una búsqueda segura y te da preguntas para secretaría, biblioteca o Comune.", "Example: Varese": "Ejemplo: Varese", "See the full school cost in simple numbers. This includes free help and scholarships, so you do not plan a loan before checking free money first.": "Mira el costo escolar completo en números simples. Incluye ayuda gratuita y becas, así no planeas un préstamo antes de buscar dinero gratis.", "Choose your country, paste school text and translate it into your selected language. School words follow your country — Italian words appear only if you choose Italy. Translation uses the free MyMemory API only when you press Translate.": "Elige tu país, pega texto escolar y tradúcelo a tu idioma. Las palabras escolares siguen tu país: palabras italianas solo si eliges Italia. La traducción usa la API gratuita solo cuando pulsas Traducir.", "For a US college, GradBuddy estimates costs, grants and loans, then makes a full plan. The example below is ready — press the button, or change it to your college and major.": "Para una universidad de EE. UU., GradBuddy estima costos, becas y préstamos y hace un plan completo. El ejemplo está listo: pulsa el botón o cámbialo a tu universidad y carrera.", "this calculator works locally for any school and any country. Below it, the real GradBuddy Plan API makes a US-college loan plan. No API key and no payment are needed.": "esta calculadora funciona localmente para cualquier escuela y país. Debajo, la API real GradBuddy hace un plan de préstamo para universidades de EE. UU. Sin clave API y sin pago.", "Estimate only. Always read the real loan contract and ask an adult or school office before signing.": "Solo estimación. Lee siempre el contrato real y pregunta a un adulto o secretaría antes de firmar.", "Years of study": "Años de estudio", "years": "años", "in": "en", "Simple study plan: fix the weakest topic first, do 25 minutes, rest 5 minutes, then test yourself with 5 questions.": "Plan simple: corrige primero el tema más débil, estudia 25 minutos, descansa 5 y hazte 5 preguntas.", "Check the official school, library or Comune page before you go. Do not pay a random website for “free” help.": "Revisa la página oficial de escuela, biblioteca o Comune antes de ir. No pagues a una web cualquiera por ayuda “gratis”.", "Nothing is sent until you press the button. Then your college, major, state and family income go to GradBuddy to estimate grants. ClearStudent does not store them. GradBuddy says income is only for the estimate and is not kept in the link or logs.": "Nada se envía hasta pulsar el botón. Entonces universidad, carrera, estado e ingresos van a GradBuddy para estimar becas. ClearStudent no los guarda. GradBuddy dice que los ingresos son solo para la estimación y no se guardan en enlace ni registros."},
it:{"English for now": "Inglese per ora", "Privacy: your pasted text is sent to MyMemory only after you press Translate. Do not paste passwords or private documents. Free use has a daily limit.": "Privacy: il testo incollato viene inviato a MyMemory solo dopo aver premuto Traduci. Non incollare password o documenti privati. L’uso gratuito ha un limite giornaliero.", "National ID number if asked": "Numero documento nazionale se richiesto", "Open →": "Apri →", "Economics": "Economia", "Student help": "Aiuto studenti", "Two ways:": "Due modi:", "Your numbers": "I tuoi numeri", "Simple result": "Risultato semplice", "Total cost": "Costo totale", "Grants + family": "Borse + famiglia", "Money still needed": "Soldi che mancano ancora", "Loan monthly payment": "Rata mensile del prestito", "Education cost inputs": "Dati costo studio", "Tuition and fees each year": "Retta e tasse ogni anno", "Living, books and transport each year": "Alloggio, libri e trasporto ogni anno", "Grants and scholarships each year": "Borse e aiuti ogni anno", "Family can pay each year": "La famiglia può pagare ogni anno", "Loan you may take": "Prestito che potresti prendere", "Loan interest": "Interesse del prestito", "Years to repay loan": "Anni per ripagare il prestito", "Free help checklist": "Lista aiuti gratuiti", "Ask the school office about fee discounts and payment in parts.": "Chiedi in segreteria sconti e pagamento a rate.", "Search scholarships for your city, region, school and family income.": "Cerca borse per città, regione, scuola e reddito familiare.", "Ask about free or cheaper books, transport pass and school meals.": "Chiedi libri gratuiti o economici, abbonamento trasporto e mensa.", "Check deadlines and documents for every grant.": "Controlla scadenze e documenti per ogni aiuto.", "Ask a teacher or school counsellor to check your plan.": "Chiedi a un insegnante o consulente di controllare il tuo piano.", "Before any loan": "Prima di qualsiasi prestito", "Write the total you must repay, not only the monthly payment.": "Scrivi il totale da ripagare, non solo la rata mensile.", "Check interest, fees and what happens if you pay late.": "Controlla interessi, spese e cosa succede se paghi in ritardo.", "Compare at least two options.": "Confronta almeno due opzioni.", "Do not sign under pressure. Take the paper home and read it in ClearStudent.": "Non firmare sotto pressione. Porta il foglio a casa e leggilo in ClearStudent.", "Good plan: grants and family money cover the full cost. Keep checking free help every year.": "Buon piano: borse e famiglia coprono tutto. Continua a cercare aiuti gratuiti ogni anno.", "Possible plan: the loan covers the gap. Check the monthly payment is safe before you sign.": "Piano possibile: il prestito copre la differenza. Controlla che la rata sia sicura prima di firmare.", "Real GradBuddy plan (US colleges)": "Vero piano GradBuddy (università USA)", "GradBuddy student loan plan": "Piano prestito studenti GradBuddy", "College name or ID": "Nome università o ID", "Major": "Corso di studio", "US state": "Stato USA", "Family income each year": "Reddito familiare ogni anno", "Family can pay each year (optional)": "La famiglia può pagare ogni anno (facoltativo)", "Student work can pay each year (optional)": "Lavoro studente ogni anno (facoltativo)", "Making your GradBuddy plan…": "Sto creando il tuo piano GradBuddy…", "Get GradBuddy Plan": "Ottieni piano GradBuddy", "This can take a few seconds. GradBuddy is solving the loan plan.": "Può richiedere pochi secondi. GradBuddy sta calcolando il piano.", "Estimated cost each year": "Costo stimato ogni anno", "Estimated grants each year": "Borse stimate ogni anno", "Total borrowed": "Totale preso in prestito", "Suggested monthly payment": "Rata mensile consigliata", "Open my full GradBuddy plan": "Apri il mio piano GradBuddy completo", "Privacy:": "Privacy:", "Copy": "Copia", "Copied": "Copiato", "Form type": "Tipo di modulo", "Showing form help for": "Aiuto moduli per", "Follow my language country again": "Segui di nuovo il paese della mia lingua", "What the words mean": "Cosa significano le parole", "Documents to prepare": "Documenti da preparare", "Copy sentence": "Copia frase", "Copy this sentence to ask for help": "Copia questa frase per chiedere aiuto", "Copy this Italian sentence": "Copia questa frase italiana", "Search country…": "Cerca paese…", "Search country": "Cerca paese", "No country found. Try Pakistan, Italy or Spain.": "Nessun paese trovato. Prova Pakistan, Italia o Spagna.", "Understand school forms step by step. Choose your country first, so you only see fields and documents for that country, then prepare documents and copy a simple sentence to ask for help.": "Capisci i moduli scolastici passo dopo passo. Scegli prima il tuo paese, così vedi solo campi e documenti di quel paese, prepara i documenti e copia una frase semplice per chiedere aiuto.", "Italian words like codice fiscale appear only because Italy is selected.": "Parole italiane come codice fiscale appaiono solo perché è selezionata l'Italia.", "Italy-only words and documents are hidden. This is a general checklist, not legal advice — the school office decides what it really needs.": "Parole e documenti solo italiani sono nascosti. È una lista generale, non un consiglio legale: la segreteria decide cosa serve davvero.", "Read the deadline first.": "Leggi prima la scadenza.", "Fill names and numbers slowly.": "Compila nomi e numeri lentamente.", "Check every document is attached.": "Controlla che ogni documento sia allegato.", "Take a photo/copy before you send it.": "Fai una foto/copia prima di inviarlo.", "School enrolment / school office form": "Modulo iscrizione / segreteria", "Scholarship / free help form": "Modulo borsa di studio / aiuto gratuito", "Absence / late arrival note": "Nota assenza / ritardo", "Student first name and family name.": "Nome e cognome dello studente.", "Student first name and family name, exactly as on the ID document.": "Nome e cognome, esattamente come sul documento.", "Full name": "Nome completo", "Home address": "Indirizzo di casa", "Home address where the student officially lives.": "Indirizzo dove vive ufficialmente lo studente.", "Address where the student lives now.": "Indirizzo dove vive ora lo studente.", "Parent / guardian": "Genitore / tutore", "Parent or legal guardian who signs.": "Genitore o tutore legale che firma.", "Parent/guardian signature.": "Firma del genitore/tutore.", "Signature": "Firma", "Signature. A parent/guardian signs if the student is under 18.": "Firma. Firma un genitore/tutore se lo studente ha meno di 18 anni.", "Date of birth": "Data di nascita", "Day, month and year the student was born.": "Giorno, mese e anno di nascita dello studente.", "Deadline": "Scadenza", "Deadline. Send the form before this date.": "Scadenza. Invia il modulo prima di questa data.", "Send the form before this date.": "Invia il modulo prima di questa data.", "Attachments": "Allegati", "Extra documents you must attach.": "Documenti extra da allegare.", "Bank details": "Dati bancari", "Bank account code for payment. Check every number slowly.": "Codice conto per pagamento. Controlla ogni numero lentamente.", "Account details for payment. Check every number slowly and only give them to the official office.": "Dati conto per pagamento. Controlla ogni numero lentamente e dalli solo all'ufficio ufficiale.", "Family income proof": "Prova reddito familiare", "A document that shows family income, if the grant asks for it.": "Documento che mostra il reddito familiare, se l'aiuto lo chiede.", "Family income document used for many discounts and grants in Italy.": "Documento reddito usato per molti sconti e aiuti in Italia.", "A signed statement that your information is true.": "Dichiarazione firmata che le tue informazioni sono vere.", "Italian tax code. Copy it exactly from the card/document.": "Codice fiscale italiano. Copialo esattamente dalla tessera/documento.", "Student ID or passport": "Documento o passaporto studente", "Student ID or passport if asked": "Documento o passaporto se richiesto", "Student ID": "Documento studente", "Parent/guardian ID": "Documento genitore/tutore", "Proof of address if asked": "Prova indirizzo se richiesta", "Previous school report if asked": "Pagella precedente se richiesta", "ISEE document": "Documento ISEE", "Student ID and codice fiscale": "Documento e codice fiscale", "School enrolment proof": "Prova iscrizione", "Grades/report if asked": "Voti/pagella se richiesti", "Bank IBAN if payment is by bank": "IBAN se il pagamento è bancario", "Family income proof if asked": "Prova reddito se richiesta", "Signed note": "Nota firmata", "Doctor certificate if asked": "Certificato medico se richiesto", "Doctor certificate, only if the school asks for it.": "Certificato medico, solo se la scuola lo chiede.", "Medical certificate, only if the school asks for it.": "Certificato medico, solo se la scuola lo chiede.", "Doctor note": "Nota del medico", "Doctor note if asked": "Nota del medico se richiesta", "Parent signature": "Firma del genitore", "Student school diary/register if your school uses one": "Diario/registro scolastico se la scuola lo usa", "Date": "Data", "Reason": "Motivo", "Short true reason, for example illness or family reason.": "Motivo breve e vero, per esempio malattia o famiglia.", "The day of absence or late arrival.": "Giorno di assenza o ritardo.", "National ID number": "Numero documento nazionale", "Only write an ID number if the official form asks for it. Copy it exactly from the document.": "Scrivi un numero documento solo se il modulo ufficiale lo chiede. Copialo esattamente.", "School text": "Testo scolastico", "Translate from": "Traduci da", "Translate to": "Traduci in", "Translate from language": "Traduci da lingua", "Translate to language": "Traduci in lingua", "Translate": "Traduci", "Translation": "Traduzione", "Translating…": "Traduzione in corso…", "Paste school text here…": "Incolla testo scolastico qui…", "Paste school text first.": "Incolla prima testo scolastico.", "Your translation will appear here.": "La tua traduzione apparirà qui.", "Copy translation": "Copia traduzione", "School words found": "Parole scolastiche trovate", "School-word glossary": "Glossario parole scolastiche", "Showing school words for": "Parole scolastiche per", ". This country is shared with Form Help.": ". Questo paese è condiviso con Aiuto moduli.", "Translator did not answer": "Il traduttore non ha risposto", "Translator limit or error": "Limite o errore traduttore", "Done. Check important dates and numbers with the school office.": "Fatto. Controlla date e numeri importanti con la segreteria.", "Your grades": "I tuoi voti", "Your plan": "Il tuo piano", "Grades counted:": "Voti contati:", "Average now:": "Media ora:", "Target:": "Obiettivo:", "Target average": "Media obiettivo", "Future grades count": "Numero voti futuri", "Use school grades from 0 to 10. See your average now and what grade you need next.": "Usa voti scolastici da 0 a 10. Vedi la tua media ora e che voto ti serve dopo.", "Write your grades first, for example: 6, 7, 5, 8.": "Scrivi prima i tuoi voti, per esempio: 6, 7, 5, 8.", "You already reached the target average. Keep your grades steady.": "Hai già raggiunto la media obiettivo. Mantieni i tuoi voti.", "Search near you": "Cerca vicino a te", "What do you need?": "Cosa ti serve?", "Free school books": "Libri scolastici gratuiti", "Free study place / library": "Posto studio gratuito / biblioteca", "School meals help": "Aiuto mensa scolastica", "Transport discount": "Sconto trasporto", "Scholarship / Comune help": "Borsa / aiuto Comune", "City or school area": "Città o zona della scuola", "Search real local help": "Cerca aiuto locale vero", "Places to ask": "Posti dove chiedere", "School office (segreteria)": "Segreteria scolastica", "School library and public library": "Biblioteca scolastica e pubblica", "Comune social services / education office": "Servizi sociali / istruzione Comune", "Teacher or school counsellor": "Insegnante o consulente scolastico", "Local charity or community centre": "Carità locale o centro comunitario", "Copy question": "Copia domanda", "Italian questions to copy": "Domande italiane da copiare", "Find real help near your school without fake listings. ClearStudent makes a safe search and gives you questions to ask the school office, library or Comune.": "Trova aiuto vero vicino alla scuola senza elenchi falsi. ClearStudent fa una ricerca sicura e ti dà domande per segreteria, biblioteca o Comune.", "Example: Varese": "Esempio: Varese", "See the full school cost in simple numbers. This includes free help and scholarships, so you do not plan a loan before checking free money first.": "Vedi il costo scolastico completo in numeri semplici. Include aiuti gratuiti e borse, così non pianifichi un prestito prima di cercare soldi gratuiti.", "Choose your country, paste school text and translate it into your selected language. School words follow your country — Italian words appear only if you choose Italy. Translation uses the free MyMemory API only when you press Translate.": "Scegli il tuo paese, incolla testo scolastico e traducilo nella tua lingua. Le parole scolastiche seguono il tuo paese: parole italiane solo se scegli Italia. La traduzione usa l'API gratuita solo quando premi Traduci.", "For a US college, GradBuddy estimates costs, grants and loans, then makes a full plan. The example below is ready — press the button, or change it to your college and major.": "Per un'università USA, GradBuddy stima costi, borse e prestiti e crea un piano completo. L'esempio è pronto: premi il pulsante o cambialo con la tua università e corso.", "this calculator works locally for any school and any country. Below it, the real GradBuddy Plan API makes a US-college loan plan. No API key and no payment are needed.": "questa calcolatrice funziona localmente per ogni scuola e paese. Sotto, la vera API GradBuddy crea un piano prestito per università USA. Nessuna chiave API e nessun pagamento.", "Estimate only. Always read the real loan contract and ask an adult or school office before signing.": "Solo stima. Leggi sempre il contratto vero e chiedi a un adulto o alla segreteria prima di firmare.", "Years of study": "Anni di studio", "years": "anni", "in": "in", "Simple study plan: fix the weakest topic first, do 25 minutes, rest 5 minutes, then test yourself with 5 questions.": "Piano semplice: sistema prima l'argomento più debole, studia 25 minuti, riposa 5, poi fai 5 domande.", "Check the official school, library or Comune page before you go. Do not pay a random website for “free” help.": "Controlla la pagina ufficiale di scuola, biblioteca o Comune prima di andare. Non pagare un sito a caso per aiuto “gratuito”.", "Nothing is sent until you press the button. Then your college, major, state and family income go to GradBuddy to estimate grants. ClearStudent does not store them. GradBuddy says income is only for the estimate and is not kept in the link or logs.": "Nulla viene inviato finché non premi il pulsante. Poi università, corso, stato e reddito vanno a GradBuddy per stimare le borse. ClearStudent non li salva. GradBuddy dice che il reddito serve solo per la stima e non resta in link o log."},
ur:{"English for now": "فی الحال انگریزی", "Privacy: your pasted text is sent to MyMemory only after you press Translate. Do not paste passwords or private documents. Free use has a daily limit.": "رازداری: آپ کا چسپاں کردہ متن صرف ترجمہ دبانے کے بعد MyMemory کو بھیجا جاتا ہے۔ پاس ورڈ یا نجی دستاویزات چسپاں نہ کریں۔ مفت استعمال کی روزانہ حد ہے۔", "National ID number if asked": "قومی شناختی نمبر اگر مانگیں", "Open →": "کھولیں ←", "Economics": "معاشیات", "Student help": "طلبہ کی مدد", "Two ways:": "دو طریقے:", "Your numbers": "آپ کے اعداد", "Simple result": "آسان نتیجہ", "Total cost": "کل لاگت", "Grants + family": "وظائف + خاندان", "Money still needed": "ابھی درکار رقم", "Loan monthly payment": "قرض کی ماہانہ قسط", "Education cost inputs": "تعلیمی لاگت کی تفصیل", "Tuition and fees each year": "ہر سال فیس", "Living, books and transport each year": "ہر سال رہائش، کتابیں اور سفر", "Grants and scholarships each year": "ہر سال وظائف اور مدد", "Family can pay each year": "خاندان ہر سال دے سکتا ہے", "Loan you may take": "قرض جو آپ لے سکتے ہیں", "Loan interest": "قرض کا سود", "Years to repay loan": "قرض واپس کرنے کے سال", "Free help checklist": "مفت مدد کی فہرست", "Ask the school office about fee discounts and payment in parts.": "اسکول دفتر سے فیس رعایت اور قسطوں میں ادائیگی پوچھیں۔", "Search scholarships for your city, region, school and family income.": "اپنے شہر، علاقے، اسکول اور خاندانی آمدنی کے لیے وظائف تلاش کریں۔", "Ask about free or cheaper books, transport pass and school meals.": "مفت یا سستی کتابیں، ٹرانسپورٹ پاس اور اسکول کھانا پوچھیں۔", "Check deadlines and documents for every grant.": "ہر مدد کی آخری تاریخ اور دستاویزات دیکھیں۔", "Ask a teacher or school counsellor to check your plan.": "استاد یا اسکول مشیر سے اپنا منصوبہ چیک کروائیں۔", "Before any loan": "کسی قرض سے پہلے", "Write the total you must repay, not only the monthly payment.": "کل واپس کرنے والی رقم لکھیں، صرف ماہانہ قسط نہیں۔", "Check interest, fees and what happens if you pay late.": "سود، فیس اور دیر سے ادائیگی پر کیا ہوگا دیکھیں۔", "Compare at least two options.": "کم از کم دو آپشنز کا موازنہ کریں۔", "Do not sign under pressure. Take the paper home and read it in ClearStudent.": "دباؤ میں دستخط نہ کریں۔ کاغذ گھر لے جائیں اور ClearStudent میں پڑھیں۔", "Good plan: grants and family money cover the full cost. Keep checking free help every year.": "اچھا منصوبہ: وظائف اور خاندان پورا خرچ پورا کرتے ہیں۔ ہر سال مفت مدد دیکھتے رہیں۔", "Possible plan: the loan covers the gap. Check the monthly payment is safe before you sign.": "ممکن منصوبہ: قرض کمی پوری کرتا ہے۔ دستخط سے پہلے ماہانہ قسط محفوظ ہے یا نہیں دیکھیں۔", "Real GradBuddy plan (US colleges)": "اصل GradBuddy منصوبہ (امریکی کالج)", "GradBuddy student loan plan": "GradBuddy طلبہ قرض منصوبہ", "College name or ID": "کالج کا نام یا ID", "Major": "مضمون", "US state": "امریکی ریاست", "Family income each year": "خاندانی آمدنی ہر سال", "Family can pay each year (optional)": "خاندان ہر سال دے سکتا ہے (اختیاری)", "Student work can pay each year (optional)": "طالب علم کا کام ہر سال (اختیاری)", "Making your GradBuddy plan…": "آپ کا GradBuddy منصوبہ بن رہا ہے…", "Get GradBuddy Plan": "GradBuddy منصوبہ حاصل کریں", "This can take a few seconds. GradBuddy is solving the loan plan.": "چند سیکنڈ لگ سکتے ہیں۔ GradBuddy قرض منصوبہ بنا رہا ہے۔", "Estimated cost each year": "ہر سال اندازاً لاگت", "Estimated grants each year": "ہر سال اندازاً وظائف", "Total borrowed": "کل قرض", "Suggested monthly payment": "تجویز کردہ ماہانہ قسط", "Open my full GradBuddy plan": "میرا مکمل GradBuddy منصوبہ کھولیں", "Privacy:": "رازداری:", "Copy": "کاپی کریں", "Copied": "کاپی ہو گیا", "Form type": "فارم کی قسم", "Showing form help for": "فارم مدد برائے", "Follow my language country again": "میری زبان کے ملک کو دوبارہ فالو کریں", "What the words mean": "الفاظ کا مطلب", "Documents to prepare": "تیار کرنے والے دستاویزات", "Copy sentence": "جملہ کاپی کریں", "Copy this sentence to ask for help": "مدد مانگنے کے لیے یہ جملہ کاپی کریں", "Copy this Italian sentence": "یہ اطالوی جملہ کاپی کریں", "Search country…": "ملک تلاش کریں…", "Search country": "ملک تلاش کریں", "No country found. Try Pakistan, Italy or Spain.": "کوئی ملک نہیں ملا۔ پاکستان، اٹلی یا اسپین آزمائیں۔", "Understand school forms step by step. Choose your country first, so you only see fields and documents for that country, then prepare documents and copy a simple sentence to ask for help.": "اسکول فارم قدم بہ قدم سمجھیں۔ پہلے اپنا ملک چنیں، تاکہ صرف اس ملک کے خانے اور دستاویزات نظر آئیں، دستاویزات تیار کریں اور مدد کے لیے آسان جملہ کاپی کریں۔", "Italian words like codice fiscale appear only because Italy is selected.": "codice fiscale جیسے اطالوی الفاظ صرف اس لیے ہیں کہ اٹلی منتخب ہے۔", "Italy-only words and documents are hidden. This is a general checklist, not legal advice — the school office decides what it really needs.": "صرف اٹلی کے الفاظ اور دستاویزات چھپے ہیں۔ یہ عام فہرست ہے، قانونی مشورہ نہیں — اسکول دفتر فیصلہ کرتا ہے اصل میں کیا چاہیے۔", "Read the deadline first.": "پہلے آخری تاریخ پڑھیں۔", "Fill names and numbers slowly.": "نام اور نمبر آہستہ لکھیں۔", "Check every document is attached.": "دیکھیں ہر دستاویز منسلک ہے۔", "Take a photo/copy before you send it.": "بھیجنے سے پہلے تصویر/کاپی لیں۔", "School enrolment / school office form": "داخلہ / اسکول دفتر فارم", "Scholarship / free help form": "وظیفہ / مفت مدد فارم", "Absence / late arrival note": "غیر حاضری / دیر سے آنے کا نوٹ", "Student first name and family name.": "طالب علم کا پہلا نام اور خاندانی نام۔", "Student first name and family name, exactly as on the ID document.": "پہلا نام اور خاندانی نام، بالکل شناختی دستاویز جیسا۔", "Full name": "مکمل نام", "Home address": "گھر کا پتہ", "Home address where the student officially lives.": "پتہ جہاں طالب علم سرکاری طور پر رہتا ہے۔", "Address where the student lives now.": "پتہ جہاں طالب علم اب رہتا ہے۔", "Parent / guardian": "والدین / سرپرست", "Parent or legal guardian who signs.": "والد یا قانونی سرپرست جو دستخط کرتا ہے۔", "Parent/guardian signature.": "والدین/سرپرست کے دستخط۔", "Signature": "دستخط", "Signature. A parent/guardian signs if the student is under 18.": "دستخط۔ اگر طالب علم 18 سے کم ہے تو والدین/سرپرست دستخط کرتے ہیں۔", "Date of birth": "تاریخ پیدائش", "Day, month and year the student was born.": "طالب علم کی پیدائش کا دن، مہینہ اور سال۔", "Deadline": "آخری تاریخ", "Deadline. Send the form before this date.": "آخری تاریخ۔ فارم اس تاریخ سے پہلے بھیجیں۔", "Send the form before this date.": "فارم اس تاریخ سے پہلے بھیجیں۔", "Attachments": "منسلکات", "Extra documents you must attach.": "اضافی دستاویزات جو منسلک کرنے ہیں۔", "Bank details": "بینک تفصیلات", "Bank account code for payment. Check every number slowly.": "ادائیگی کے لیے بینک اکاؤنٹ کوڈ۔ ہر نمبر آہستہ دیکھیں۔", "Account details for payment. Check every number slowly and only give them to the official office.": "ادائیگی کے لیے اکاؤنٹ تفصیلات۔ ہر نمبر آہستہ دیکھیں اور صرف سرکاری دفتر کو دیں۔", "Family income proof": "خاندانی آمدنی کا ثبوت", "A document that shows family income, if the grant asks for it.": "دستاویز جو خاندانی آمدنی دکھائے، اگر مدد مانگے۔", "Family income document used for many discounts and grants in Italy.": "آمدنی دستاویز جو اٹلی میں کئی رعایتوں اور مدد کے لیے استعمال ہوتی ہے۔", "A signed statement that your information is true.": "دستخط شدہ بیان کہ آپ کی معلومات سچ ہیں۔", "Italian tax code. Copy it exactly from the card/document.": "اطالوی ٹیکس کوڈ۔ کارڈ/دستاویز سے بالکل ویسا لکھیں۔", "Student ID or passport": "طالب علم شناخت یا پاسپورٹ", "Student ID or passport if asked": "شناخت یا پاسپورٹ اگر مانگیں", "Student ID": "طالب علم شناخت", "Parent/guardian ID": "والدین/سرپرست شناخت", "Proof of address if asked": "پتے کا ثبوت اگر مانگیں", "Previous school report if asked": "پچھلی اسکول رپورٹ اگر مانگیں", "ISEE document": "ISEE دستاویز", "Student ID and codice fiscale": "شناخت اور codice fiscale", "School enrolment proof": "داخلے کا ثبوت", "Grades/report if asked": "نمبر/رپورٹ اگر مانگیں", "Bank IBAN if payment is by bank": "بینک IBAN اگر ادائیگی بینک سے ہو", "Family income proof if asked": "آمدنی ثبوت اگر مانگیں", "Signed note": "دستخط شدہ نوٹ", "Doctor certificate if asked": "ڈاکٹر سرٹیفکیٹ اگر مانگیں", "Doctor certificate, only if the school asks for it.": "ڈاکٹر سرٹیفکیٹ، صرف اگر اسکول مانگے۔", "Medical certificate, only if the school asks for it.": "طبی سرٹیفکیٹ، صرف اگر اسکول مانگے۔", "Doctor note": "ڈاکٹر نوٹ", "Doctor note if asked": "ڈاکٹر نوٹ اگر مانگیں", "Parent signature": "والدین کے دستخط", "Student school diary/register if your school uses one": "اسکول ڈائری/رجسٹر اگر اسکول استعمال کرتا ہے", "Date": "تاریخ", "Reason": "وجہ", "Short true reason, for example illness or family reason.": "مختصر سچی وجہ، مثلاً بیماری یا خاندانی وجہ۔", "The day of absence or late arrival.": "غیر حاضری یا دیر سے آنے کا دن۔", "National ID number": "قومی شناختی نمبر", "Only write an ID number if the official form asks for it. Copy it exactly from the document.": "شناختی نمبر صرف تب لکھیں جب سرکاری فارم مانگے۔ دستاویز سے بالکل ویسا لکھیں۔", "School text": "اسکول متن", "Translate from": "ترجمہ از", "Translate to": "ترجمہ بہ", "Translate from language": "زبان سے ترجمہ", "Translate to language": "زبان میں ترجمہ", "Translate": "ترجمہ کریں", "Translation": "ترجمہ", "Translating…": "ترجمہ ہو رہا ہے…", "Paste school text here…": "اسکول متن یہاں چسپاں کریں…", "Paste school text first.": "پہلے اسکول متن چسپاں کریں۔", "Your translation will appear here.": "آپ کا ترجمہ یہاں نظر آئے گا۔", "Copy translation": "ترجمہ کاپی کریں", "School words found": "اسکول الفاظ ملے", "School-word glossary": "اسکول الفاظ کی لغت", "Showing school words for": "اسکول الفاظ برائے", ". This country is shared with Form Help.": "۔ یہ ملک فارم مدد کے ساتھ مشترک ہے۔", "Translator did not answer": "مترجم نے جواب نہیں دیا", "Translator limit or error": "مترجم حد یا خرابی", "Done. Check important dates and numbers with the school office.": "ہو گیا۔ اہم تاریخیں اور نمبر اسکول دفتر سے دیکھیں۔", "Your grades": "آپ کے نمبر", "Your plan": "آپ کا منصوبہ", "Grades counted:": "گنے گئے نمبر:", "Average now:": "اب اوسط:", "Target:": "ہدف:", "Target average": "ہدف اوسط", "Future grades count": "مستقبل کے نمبروں کی تعداد", "Use school grades from 0 to 10. See your average now and what grade you need next.": "اسکول نمبر 0 سے 10 استعمال کریں۔ اب اپنی اوسط دیکھیں اور اگلا کون سا نمبر چاہیے۔", "Write your grades first, for example: 6, 7, 5, 8.": "پہلے اپنے نمبر لکھیں، مثلاً: 6, 7, 5, 8۔", "You already reached the target average. Keep your grades steady.": "آپ ہدف اوسط تک پہنچ چکے ہیں۔ نمبر برقرار رکھیں۔", "Search near you": "اپنے قریب تلاش کریں", "What do you need?": "آپ کو کیا چاہیے؟", "Free school books": "مفت اسکول کتابیں", "Free study place / library": "مفت مطالعہ جگہ / لائبریری", "School meals help": "اسکول کھانے کی مدد", "Transport discount": "ٹرانسپورٹ رعایت", "Scholarship / Comune help": "وظیفہ / Comune مدد", "City or school area": "شہر یا اسکول علاقہ", "Search real local help": "اصل مقامی مدد تلاش کریں", "Places to ask": "پوچھنے کی جگہیں", "School office (segreteria)": "اسکول دفتر (segreteria)", "School library and public library": "اسکول لائبریری اور عوامی لائبریری", "Comune social services / education office": "Comune سماجی خدمات / تعلیمی دفتر", "Teacher or school counsellor": "استاد یا اسکول مشیر", "Local charity or community centre": "مقامی خیرات یا کمیونٹی سینٹر", "Copy question": "سوال کاپی کریں", "Italian questions to copy": "کاپی کرنے کے اطالوی سوالات", "Find real help near your school without fake listings. ClearStudent makes a safe search and gives you questions to ask the school office, library or Comune.": "جعلی فہرستوں کے بغیر اسکول کے قریب اصل مدد تلاش کریں۔ ClearStudent محفوظ تلاش کرتا ہے اور اسکول دفتر، لائبریری یا Comune کے لیے سوالات دیتا ہے۔", "Example: Varese": "مثال: Varese", "See the full school cost in simple numbers. This includes free help and scholarships, so you do not plan a loan before checking free money first.": "پورا اسکول خرچ آسان اعداد میں دیکھیں۔ اس میں مفت مدد اور وظائف شامل ہیں، تاکہ مفت رقم دیکھنے سے پہلے قرض کا منصوبہ نہ بنائیں۔", "Choose your country, paste school text and translate it into your selected language. School words follow your country — Italian words appear only if you choose Italy. Translation uses the free MyMemory API only when you press Translate.": "اپنا ملک چنیں، اسکول متن چسپاں کریں اور اپنی منتخب زبان میں ترجمہ کریں۔ اسکول الفاظ آپ کے ملک کے مطابق ہیں — اطالوی الفاظ صرف اٹلی چننے پر۔ ترجمہ مفت API صرف ترجمہ دبانے پر استعمال کرتا ہے۔", "For a US college, GradBuddy estimates costs, grants and loans, then makes a full plan. The example below is ready — press the button, or change it to your college and major.": "امریکی کالج کے لیے GradBuddy لاگت، وظائف اور قرض کا اندازہ لگا کر مکمل منصوبہ بناتا ہے۔ نیچے مثال تیار ہے — بٹن دبائیں، یا اپنے کالج اور مضمون میں بدلیں۔", "this calculator works locally for any school and any country. Below it, the real GradBuddy Plan API makes a US-college loan plan. No API key and no payment are needed.": "یہ کیلکولیٹر کسی بھی اسکول اور ملک کے لیے مقامی طور پر کام کرتا ہے۔ نیچے اصل GradBuddy API امریکی کالج قرض منصوبہ بناتی ہے۔ کوئی API کلید اور ادائیگی نہیں چاہیے۔", "Estimate only. Always read the real loan contract and ask an adult or school office before signing.": "صرف اندازہ ہے۔ دستخط سے پہلے اصل قرض معاہدہ پڑھیں اور بڑے یا اسکول دفتر سے پوچھیں۔", "Years of study": "پڑھائی کے سال", "years": "سال", "in": "میں", "Simple study plan: fix the weakest topic first, do 25 minutes, rest 5 minutes, then test yourself with 5 questions.": "آسان مطالعہ منصوبہ: پہلے کمزور موضوع ٹھیک کریں، 25 منٹ پڑھیں، 5 منٹ آرام، پھر 5 سوالات سے خود کو آزمائیں۔", "Check the official school, library or Comune page before you go. Do not pay a random website for “free” help.": "جانے سے پہلے اسکول، لائبریری یا Comune کا سرکاری صفحہ دیکھیں۔ “مفت” مدد کے لیے کسی ویب سائٹ کو ادائیگی نہ کریں۔", "Nothing is sent until you press the button. Then your college, major, state and family income go to GradBuddy to estimate grants. ClearStudent does not store them. GradBuddy says income is only for the estimate and is not kept in the link or logs.": "بٹن دبانے تک کچھ نہیں بھیجا جاتا۔ پھر کالج، مضمون، ریاست اور خاندانی آمدنی وظائف کے اندازے کے لیے GradBuddy کو جاتی ہے۔ ClearStudent انہیں محفوظ نہیں کرتا۔ GradBuddy کہتا ہے آمدنی صرف اندازے کے لیے ہے اور لنک یا لاگز میں نہیں رہتی۔"},
};
const PREFETCH = ["Student help","Your numbers","Simple result","Total cost","Grants + family","Money still needed","Loan monthly payment","Free help checklist","Before any loan","Real GradBuddy plan (US colleges)","Get GradBuddy Plan","Estimated cost each year","Estimated grants each year","Total borrowed","Suggested monthly payment","Open my full GradBuddy plan","Form type","What the words mean","School text","Translate from","Translate to","Translation","School words found","School-word glossary","Your grades","Your plan","Target average","Search near you","What do you need?","Free school books","Free study place / library","School meals help","Transport discount","City or school area","Search real local help","Places to ask","Copy","Copied"];

const DYNAMIC_EXTRA: Record<string, Record<string,string>> = {"es": {"Pasted document": "Documento pegado", "Country": "País", "Italy": "Italia", "Pakistan": "Pakistán", "Spain": "España", "In Pakistan, a child may have a B-Form and a parent/guardian has a CNIC. Give copies only if the school officially asks.": "En Pakistán, un niño puede tener un B-Form y un padre/tutor tiene un CNIC. Da copias solo si la escuela lo pide oficialmente.", "Child B-Form and parent/guardian CNIC, only if asked": "B-Form del niño y CNIC del padre/tutor, solo si lo piden", "Translator is busy today. Try again later, or use the school words below.": "El traductor está ocupado hoy. Inténtalo más tarde o usa las palabras escolares de abajo.", "Free translator could not answer or reached its daily limit. Use the school-word list below, or open the text in another translator.": "El traductor gratuito está ocupado hoy. Inténtalo más tarde o usa las palabras escolares de abajo.", "Translating… English for now": "Traduciendo… inglés por ahora"}, "it": {"Pasted document": "Documento incollato", "Country": "Paese", "Italy": "Italia", "Pakistan": "Pakistan", "Spain": "Spagna", "In Pakistan, a child may have a B-Form and a parent/guardian has a CNIC. Give copies only if the school officially asks.": "In Pakistan, un bambino può avere un B-Form e un genitore/tutore ha un CNIC. Dai copie solo se la scuola lo chiede ufficialmente.", "Child B-Form and parent/guardian CNIC, only if asked": "B-Form del bambino e CNIC del genitore/tutore, solo se richiesto", "Translator is busy today. Try again later, or use the school words below.": "Il traduttore è occupato oggi. Riprova più tardi o usa le parole scolastiche sotto.", "Free translator could not answer or reached its daily limit. Use the school-word list below, or open the text in another translator.": "Il traduttore gratuito è occupato oggi. Riprova più tardi o usa le parole scolastiche sotto.", "Translating… English for now": "Traduzione… inglese per ora"}, "ur": {"Pasted document": "چسپاں دستاویز", "Country": "ملک", "Italy": "اٹلی", "Pakistan": "پاکستان", "Spain": "اسپین", "In Pakistan, a child may have a B-Form and a parent/guardian has a CNIC. Give copies only if the school officially asks.": "پاکستان میں بچے کے پاس B-Form ہو سکتا ہے اور والد/سرپرست کے پاس CNIC ہوتا ہے۔ نقول صرف اس وقت دیں جب اسکول سرکاری طور پر مانگے۔", "Child B-Form and parent/guardian CNIC, only if asked": "بچے کا B-Form اور والد/سرپرست کا CNIC، صرف اگر مانگا جائے", "Translator is busy today. Try again later, or use the school words below.": "مترجم آج مصروف ہے۔ بعد میں دوبارہ کوشش کریں، یا نیچے اسکول کے الفاظ استعمال کریں۔", "Free translator could not answer or reached its daily limit. Use the school-word list below, or open the text in another translator.": "مفت مترجم آج مصروف ہے۔ بعد میں دوبارہ کوشش کریں، یا نیچے اسکول کے الفاظ استعمال کریں۔", "Translating… English for now": "ترجمہ ہو رہا ہے… فی الحال انگریزی"}};
function dynamicTranslation(lang: string, clean: string) {
  if (DYNAMIC_EXTRA[lang]?.[clean]) return DYNAMIC_EXTRA[lang][clean];
  let m = clean.match(/^Not covered yet: you still need (.+)\. Look for more grants, cheaper living costs, part-time work, or a smaller-cost school\.$/);
  if (m) {
    if (lang === "es") return `Aún no está cubierto: todavía necesitas ${m[1]}. Busca más becas, gastos más baratos, trabajo a tiempo parcial o una escuela más barata.`;
    if (lang === "it") return `Non ancora coperto: ti mancano ancora ${m[1]}. Cerca più borse, costi più bassi, lavoro part-time o una scuola meno cara.`;
    if (lang === "ur") return `ابھی پورا نہیں ہوا: آپ کو ابھی ${m[1]} اور چاہیے۔ مزید گرانٹس، سستے اخراجات، جز وقتی کام یا سستا اسکول تلاش کریں۔`;
  }
  m = clean.match(/^You need about (.+) average in the next (\d+) grade\(s\)\.$/);
  if (m) {
    if (lang === "es") return `Necesitas más o menos ${m[1]} de promedio en las próximas ${m[2]} notas.`;
    if (lang === "it") return `Ti serve circa ${m[1]} di media nei prossimi ${m[2]} voti.`;
    if (lang === "ur") return `اگلے ${m[2]} نمبروں میں آپ کو تقریباً ${m[1]} اوسط چاہیے۔`;
  }
  m = clean.match(/^To reach (?:an? )?average (?:of )?(.+?),? you need (?:about )?(.+) in the next (\d+) grade\(s\)\.?$/i);
  if (m) {
    if (lang === "es") return `Para llegar a ${m[1]} de promedio, necesitas más o menos ${m[2]} en las próximas ${m[3]} notas.`;
    if (lang === "it") return `Per arrivare a ${m[1]} di media, ti serve circa ${m[2]} nei prossimi ${m[3]} voti.`;
    if (lang === "ur") return `${m[1]} اوسط تک پہنچنے کے لیے اگلے ${m[3]} نمبروں میں تقریباً ${m[2]} چاہیے۔`;
  }
  m = clean.match(/^This target is not possible with only (\d+) more grade\(s\), because you would need (.+) average and the maximum is 10\. Add more future grades or choose a closer target\.$/);
  if (m) {
    if (lang === "es") return `Este objetivo no es posible con solo ${m[1]} notas más, porque necesitarías ${m[2]} de promedio y el máximo es 10. Añade más notas futuras o elige un objetivo más cercano.`;
    if (lang === "it") return `Questo obiettivo non è possibile con solo ${m[1]} voti in più, perché ti servirebbe ${m[2]} di media e il massimo è 10. Aggiungi più voti futuri o scegli un obiettivo più vicino.`;
    if (lang === "ur") return `یہ ہدف صرف ${m[1]} مزید نمبروں سے ممکن نہیں، کیونکہ آپ کو ${m[2]} اوسط چاہیے اور زیادہ سے زیادہ 10 ہے۔ مزید مستقبل کے نمبر شامل کریں یا قریب کا ہدف چنیں۔`;
  }
  return undefined;
}
function coreTranslation(lang: string, text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  const dyn = dynamicTranslation(lang, clean); if (dyn) return dyn;
  if (EXTRA[lang]?.[clean]) return EXTRA[lang][clean];
  const i = CORE_KEYS.indexOf(text.replace(/\s+/g, " ").trim() as (typeof CORE_KEYS)[number]);
  return i >= 0 ? CORE[lang]?.[i] : undefined;
}

// Free no-key translation providers, rotated on failure/quota. Core
// dictionary + localStorage cache run first, so providers are only hit
// once per language. No paid/key APIs. Direct Google endpoint not used.
const LINGVA = ["lingva.ml","translate.igna.wtf","translate.plausibility.cloud","lingva.lunar.icu","translate.projectsegfau.lt","translate.dr460nf1r3.org","lingva.garudalinux.org","translate.jae.fi"];
const LIBRE = ["translate.argosopentech.com","translate.terraprint.co","lt.vern.cc","translate.foxhaven.cyou","trans.zillyhuhn.com","libretranslate.pussthecat.org","translate.fedilab.app","translate.api.skitzen.com"];
const deadProviders = new Set<string>();
async function fetchTimeout(url: string, init?: RequestInit) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 4000);
  try { return await fetch(url, { ...init, signal: c.signal }); } finally { clearTimeout(t); }
}
async function providerTranslate(lang: string, q: string, source = "en"): Promise<string | null> {
  const tries: Array<[string, () => Promise<string | null>]> = [];
  for (const h of LINGVA) tries.push([`lingva:${h}`, async () => {
    const r = await fetchTimeout(`https://${h}/api/v1/${encodeURIComponent(source)}/${encodeURIComponent(lang)}/${encodeURIComponent(q)}`);
    if (!r.ok) return null; const d = await r.json(); return d?.translation || null;
  }]);
  for (const h of LIBRE) tries.push([`libre:${h}`, async () => {
    const r = await fetchTimeout(`https://${h}/translate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q, source, target: lang, format: "text" }) });
    if (!r.ok) return null; const d = await r.json(); return d?.translatedText || null;
  }]);
  tries.push(["apertium", async () => {
    const r = await fetchTimeout(`https://apertium.org/apy/translate?langpair=${encodeURIComponent(source)}|${encodeURIComponent(lang)}&q=${encodeURIComponent(q)}`);
    if (!r.ok) return null; const d = await r.json(); return d?.responseData?.translatedText || null;
  }]);
  const alive = tries.filter(([name]) => !deadProviders.has(name));
  for (let i = 0; i < alive.length; i += 4) {
    const group = alive.slice(i, i + 4);
    const results = await Promise.all(group.map(async ([name, fn]) => {
      try { const out = await fn(); if (!out) deadProviders.add(name); return out; }
      catch { deadProviders.add(name); return null; }
    }));
    const hit = results.find(Boolean);
    if (hit) return hit;
  }
  return null;
}
/** Free no-key chain for Language Help: Lingva/Libre/Apertium, then MyMemory. */
export async function freeTranslate(source: string, target: string, q: string): Promise<string | null> {
  if (source === target) return q;
  const viaProviders = await providerTranslate(target, q, source);
  if (viaProviders && !isBadTranslation(target, viaProviders)) return viaProviders.trim();
  try {
    const r = await fetchTimeout(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q.slice(0, 480))}&langpair=${encodeURIComponent(source)}|${encodeURIComponent(target)}`);
    if (!r.ok) return null;
    const d = await r.json();
    const out = d?.responseData?.translatedText;
    if (typeof out === "string" && out.trim() && Number(d?.responseStatus) < 400 && !isBadTranslation(target, out)) return out.trim();
  } catch { /* all free providers busy */ }
  return null;
}
async function translateBatch(lang: string, texts: string[], cache: Record<string,string>) {
  const missing = texts.filter((t) => !coreTranslation(lang,t) && !cache[`${lang}|${t}`]);
  const chunks: string[][] = []; let cur: string[] = []; let len = 0;
  for (const t of missing) { if (len + t.length > 900 && cur.length) { chunks.push(cur); cur=[]; len=0; } cur.push(t); len += t.length + 6; }
  if (cur.length) chunks.push(cur);
  for (const chunk of chunks) {
    let done = false;
    const out = await providerTranslate(lang, chunk.join("\n@@@\n"));
    if (out) {
      const parts = out.split(/\s*@@@\s*/);
      if (parts.length === chunk.length) { chunk.forEach((t,i)=>{ cache[`${lang}|${t}`] = parts[i].trim(); }); done = true; }
    }
    if (!done) { for (const t of chunk) await translateText(lang, t, cache); }
  }
}
async function translateText(lang: string, text: string, cache: Record<string, string>) {
  const core = coreTranslation(lang, text);
  if (core) return core;
  text = text.replace(/\s+/g, " ").trim();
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
  } catch { /* try providers below */ }
  const viaProviders = await providerTranslate(lang, text);
  if (viaProviders && !isBadTranslation(lang, viaProviders)) { cache[key] = viaProviders.trim(); return cache[key]; }
  return text;
}
const translatable = (s: string) => /[A-Za-z]{2,}/.test(s) && s.trim() !== "ClearStudent" && s.length < 500;

export function LanguageSetting() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem("clearread-language") || "en"; } catch { return "en"; }
  });
  const [busy, setBusy] = useState(false);
  const [incomplete, setIncomplete] = useState(false);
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

  // Layout effect: runs after DOM updates but BEFORE the browser paints,
  // so core-dictionary text is already translated on first frame (no
  // English flash on load, reload, language switch or section open).
  useLayoutEffect(() => {
    try { localStorage.setItem("clearread-language", lang); } catch { /* ignore */ }
    document.documentElement.lang = lang;
    window.dispatchEvent(new CustomEvent("clearread-language", { detail: lang }));
    document.documentElement.dir = RTL.has(lang) ? "rtl" : "ltr";
    document.title = lang === "en" ? "ClearStudent — Read, Money Plan and Student Help" : `ClearStudent — ${coreTranslation(lang, "Student life, made clear.") || "Read, Money Plan and Student Help"}`;
    const run = ++runRef.current;
    let applying = false;
    let timer: number | undefined;
    let running = false;
    let queued = false;


    // Synchronous pre-paint pass: core dictionary + cache only, no network.
    const syncCore = () => {
      if (lang === "en" || applying) return;
      const cache = loadCache();
      applying = true;
      try {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const textNode = node as Text;
          const parent = textNode.parentElement;
          if (!parent || (parent.closest(SKIP) && !parent.closest("[data-translate-ui]")) || parent.closest("textarea")) continue;
          const current = textNode.nodeValue || "";
          const saved = originals.get(textNode);
          const source = saved && current === saved.applied ? saved.source : current;
          const t = source.trim();
          if (!translatable(t)) continue;
          const hit = coreTranslation(lang, t) || cache[`${lang}|${t}`];
          if (!hit) {
            // No translation yet: show clean English now, never the
            // previous language stuck on screen (e.g. Urdu -> Swahili).
            if (saved && current === saved.applied && current !== source) textNode.nodeValue = source;
            continue;
          }
          const lead = source.match(/^\s*/)?.[0] || "";
          const trail = source.match(/\s*$/)?.[0] || "";
          const applied = lead + hit + trail;
          originals.set(textNode, { source, applied });
          if (textNode.nodeValue !== applied) textNode.nodeValue = applied;
        }
        document.querySelectorAll<HTMLElement>("[placeholder],[aria-label],[title]").forEach((el) => {
          if (el.closest(SKIP)) return;
          for (const attr of ["placeholder", "aria-label", "title"]) {
            const current = el.getAttribute(attr);
            if (!current || !translatable(current.trim())) continue;
            let map = attrOriginals.get(el);
            if (!map) { map = new Map(); attrOriginals.set(el, map); }
            const saved = map.get(attr);
            const source = saved && current === saved.applied ? saved.source : current;
            const hit = coreTranslation(lang, source.trim()) || cache[`${lang}|${source.trim()}`];
            if (!hit) { if (saved && current === saved.applied && current !== source) el.setAttribute(attr, source); continue; }
            map.set(attr, { source, applied: hit });
            if (el.getAttribute(attr) !== hit) el.setAttribute(attr, hit);
          }
        });
      } finally { applying = false; }
    };
    const applyOnce = async () => {
      if (run !== runRef.current) return;
      const cache = loadCache();
      type Job = { get: () => string; set: (v: string) => void; source: string; captured: string };
      const jobs: Job[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const textNode = node as Text;
        const parent = textNode.parentElement;
        if (!parent || (parent.closest(SKIP) && !parent.closest("[data-translate-ui]")) || parent.closest("textarea")) continue;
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
        setIncomplete(false);
        return;
      }
      const unique = [...new Set(jobs.map((j) => j.source.trim()))];
      const results = new Map<string, string>();
      // Apply core/cached translations synchronously so opening a section
      // never flashes English first. No spinner: it caused visible flicker.
      const missingNow = unique.some((t) => !coreTranslation(lang, t) && !cache[`${lang}|${t}`]);
      setBusy(missingNow);
      applying = true;
      jobs.forEach((j) => {
        const t = j.source.trim();
        const hit = coreTranslation(lang, t) || cache[`${lang}|${t}`];
        if (j.get() === j.captured) j.set(hit || t);
      });
      applying = false;
      await translateBatch(lang, unique, cache);
      unique.forEach((t) => results.set(t, coreTranslation(lang,t) || cache[`${lang}|${t}`] || t));
      if (run !== runRef.current) { setBusy(false); return; }
      try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* cache full: ignore */ }
      applying = true;
      jobs.forEach((j) => { const cur = j.get(); if (cur === j.captured || cur.trim() === j.source.trim()) j.set(results.get(j.source.trim()) || j.source.trim()); });
      applying = false;
      // Honest note: if a non-core language still has English text after
      // free providers failed/quota, keep "English for now" visible
      // instead of silently removing the Translating notice.
      setIncomplete(!EXTRA[lang] && unique.some((x) => !coreTranslation(lang, x) && !cache[`${lang}|${x}`]));
      setBusy(false);
    };
    // One translation run at a time; extra DOM changes queue a single rerun
    // instead of overlapping runs toggling the spinner.
    const apply = async () => {
      syncCore();
      if (running) { queued = true; return; }
      running = true;
      try { await applyOnce(); } finally {
        running = false;
        if (queued) { queued = false; void apply(); }
      }
    };

    void apply();
    const warm = window.setTimeout(() => {
      if (lang === "en") return;
      const cache = loadCache();
      const missing = PREFETCH.filter((t) => !coreTranslation(lang, t) && !cache[`${lang}|${t}`]);
      void translateBatch(lang, missing, cache).then(() => { try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch { /* ignore */ } });
    }, 0);
    const observer = new MutationObserver((records) => {
      if (applying) return;
      // Ignore mutations inside the language picker itself (the spinner
      // appearing/disappearing) so it cannot retrigger translation.
      const ownOnly = records.every((r) => {
        const el = r.target instanceof Element ? r.target : r.target.parentElement;
        return !!el?.closest(".language-picker");
      });
      if (ownOnly) return;
      // MutationObserver callbacks run as microtasks, before paint.
      // Run the synchronous core/cache pass right now so a newly opened
      // section never paints in English; network translation for any
      // remaining strings follows in apply() without blocking this.
      syncCore();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void apply(), 0);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => { observer.disconnect(); window.clearTimeout(timer); window.clearTimeout(warm); };
  }, [lang]);

  return (
    <div data-no-translate className="language-picker relative flex shrink-0 items-center gap-1.5 text-xs font-semibold" title="Language">
      <Globe2 size={16} aria-hidden="true" />
      <span className="hidden lg:inline">{coreTranslation(lang, "Language") || "Language"}</span>
      {(busy || incomplete) && <span role="status" className="text-[11px] text-muted-foreground">{busy ? (coreTranslation(lang, "Translating… English for now") || "Translating… English for now") : (coreTranslation(lang, "English for now") || "English for now")}</span>}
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
      
    </div>
  );
}
