# ClearStudent

**Division: Middle/High School Division**

ClearStudent turns dense PDFs and pasted text into calm, readable pages directly in the browser, then helps students with the next school-life problems around those documents: money, forms, language, grades and local help. The home hero says this in two simple lines, with **Start reading** and **Plan my money** calls to action, so a first-time visitor knows what the app does immediately. The interface uses one calm teal system across the header, section top bar, cards, inputs and buttons, with larger tap targets and a clean mobile layout.

- Live demo: https://clearpath-reading-studio.vercel.app/
- Source code: https://github.com/shahzainsaab14-cloud/clearpath-reading-studio
- Hackathon: Cosmo Hacks 2026

## Theme fit

Cosmo Hacks 2026 theme is **Tech for Student & Community Life**: solving a local problem in school or community.

In my school, students and families receive dense PDFs, circulars, forms and cost information that are hard to read and hard to act on, especially for readers with dyslexia, ADHD or visual fatigue, and for families who do not read Italian easily. ClearStudent solves this local school problem in one simple top bar:

**Read | Money Plan | Form Help | Language Help | Grade Plan | Local Help**

## Features

### Read

- Local PDF and text input: upload text-based PDFs parsed client-side with pdfjs-dist, paste raw text, or use two built-in sample documents. Empty or image-only PDFs show clear inline notices.
- Adaptive typography: Original and Adaptive views, Atkinson Hyperlegible / serif / monospace, font size, line height, letter spacing and line measure controls.
- Focus aids: bionic word-prefix bolding and a reading focus ruler.
- Readability metrics: word count, average sentence length, estimated reading time and Flesch–Kincaid grade.
- Local neural read-aloud with Kokoro voices `am_michael`, `af_bella` and `bf_emma`: WebGPU uses `q4f16`, WASM uses `q8`. First play downloads the voice once, so it may take a little time; after that it starts faster.
- Print / Save PDF export for the adapted document.
- Documents stay on the user's device and are not uploaded to a ClearStudent backend.

### Money Plan

Education cost and free-help planning in one section, aligned with the GradBuddy prize track idea of helping students make informed decisions about paying for education.

Inputs: years of study, yearly tuition/fees, yearly living/books/transport, yearly grants/scholarships, yearly family contribution, loan amount, loan interest and repayment years.

Outputs: total cost, grants + family contribution, money still needed, estimated loan monthly payment, a simple verdict, a free-help checklist and a before-any-loan checklist.

**GradBuddy API:** Money Plan also uses the real GradBuddy Plan API. The student enters a US college name/ID, major, US state, family income and optional family/work contributions, then presses **Get GradBuddy Plan**. ClearStudent sends `POST https://plan.gradbuddy.io/v1/plan` with `partner: "clearread"` from the browser; no API key or payment is needed. ClearStudent shows GradBuddy's explanation, estimated yearly cost/grants, total borrowed, suggested monthly payment and the signed `link.url` to the full plan. Family income is sent to GradBuddy only after that button press and is not stored by ClearStudent; GradBuddy states it is used only to estimate grants and is not kept in the response, share link or logs. If GradBuddy errors or times out, ClearStudent says so honestly and the local calculator above still works.

### Form Help

Step-by-step help for school enrolment/office forms, scholarship/free-help forms and absence notes, with a searchable country selector. Italian words and documents (for example codice fiscale and ISEE) appear only when Italy is selected; other countries get a general checklist in the selected site language, a well-known local ID term with a caution where one is safe to name (for example Pakistan B-Form/CNIC), and a copyable sentence to ask for help. Changing the site language follows that language's country until the user picks a country by hand. It is a general checklist, not legal advice.

### Language Help

Choose your country (shared with Form Help), paste school text and translate it into your selected language. The translator source defaults to that country's language and the target to the selected site language; both selectors offer all 113 languages.

- Translator API: free MyMemory API (`api.mymemory.translated.net/get`), no key required, called from the browser only when the user presses **Translate**. Text is split into small chunks because the free API accepts small segments and has a daily limit.
- Privacy note in the UI warns users not to paste passwords or private documents, because translated text is sent to MyMemory.
- Built-in school-word glossary follows the selected country: Italy shows Italian words, Pakistan Urdu, India Hindi, Spain Spanish, France French, Germany German, Portugal Portuguese, Bangladesh Bengali, Turkey Turkish, Ukraine Ukrainian, Romania Romanian, Poland Polish, Arabic countries Arabic, and other countries English. Meanings are shown in the selected site language (English when it matches the source language), so a Punjabi user sees Urdu school words with Punjabi meanings — Italian words appear only when Italy is chosen. Core glossary meanings are built in for the main languages; other languages use MyMemory with an artifact filter (results containing leftover English UI text are rejected and never cached) and English fallback.

### Grade Plan

Enter Italian school grades from 0 to 10, choose a target average and how many future grades are coming. ClearStudent shows the current average and the average needed in the next grades, including when the target is impossible with that many grades.

### Local Help

Search guidance for free books, study places/libraries, school meals, transport discounts and scholarship/Comune help. ClearStudent builds a real search from the student's city/area and gives copyable Italian questions for the school office, library or Comune. It does not invent fake local listings.

## Privacy

- Reader documents and PDFs stay on the device.
- Local Money Plan, form, grade and local-help checklists run locally.
- GradBuddy plan numbers, including family income, are sent to GradBuddy only after the user presses **Get GradBuddy Plan**; ClearStudent does not store them.
- Language Help text is sent to the free MyMemory translator only after the user presses Translate.

## Tech stack

- React, TypeScript, Tailwind CSS, Vite
- pdfjs-dist for client-side PDF parsing
- kokoro-js (WebGPU `q4f16` / WASM `q8`) with Web Speech API fallback
- MyMemory free translation API for Language Help
- Deployed on Vercel

## Run locally

```bash
git clone https://github.com/shahzainsaab14-cloud/clearpath-reading-studio.git
cd clearpath-reading-studio
npm install
npm run dev
```

## AI Disclosure

AI tools were used and are disclosed here. Lovable was used to scaffold and iterate on the original React interface and client-side modules from structured prompts. Pulsar / Muse assistance was used to implement and verify later authorised changes, including the student-help top-bar expansion. SHAHZAIN directed the project, chose the sections, tested the result and made product decisions. ClearStudent itself is not an AI summariser; reading documents are processed locally in the browser, and Language Help uses the disclosed MyMemory translation API only when the user presses Translate.


## Site-wide language

Use the Language selector in the header (113 searchable languages). Type the English name, native name or country — for example Urdu, Pakistan, Italian or Italy — then tap the result or press Enter. Core UI strings are built in for main languages; remaining interface text is translated with the free, no-key MyMemory API and cached in the browser, with English fallback. Urdu/Arabic/Persian/Hebrew/Pashto use right-to-left layout. Your document text is not sent for UI translation. The selected language also controls Language Help: it follows that language's country (shared with Form Help), the glossary source words follow the country, meanings and the default translation target follow the selected language, and all 113 languages are available as translation source and target.
