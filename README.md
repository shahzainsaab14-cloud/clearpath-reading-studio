# ClearRead

**Division: Middle/High School Division**

ClearRead turns dense PDFs and pasted text into calm, readable pages directly in the browser, then helps students with the next school-life problems around those documents: money, forms, language, grades and local help.

- Live demo: https://clearpath-reading-studio.vercel.app/
- Source code: https://github.com/shahzainsaab14-cloud/clearpath-reading-studio
- Hackathon: Cosmo Hacks 2026

## Theme fit

Cosmo Hacks 2026 theme is **Tech for Student & Community Life**: solving a local problem in school or community.

In my school, students and families receive dense PDFs, circulars, forms and cost information that are hard to read and hard to act on, especially for readers with dyslexia, ADHD or visual fatigue, and for families who do not read Italian easily. ClearRead solves this local school problem in one simple top bar:

**Read | Money Plan | Form Help | Language Help | Grade Plan | Local Help**

## Features

### Read

- Local PDF and text input: upload text-based PDFs parsed client-side with pdfjs-dist, paste raw text, or use two built-in sample documents. Empty or image-only PDFs show clear inline notices.
- Adaptive typography: Original and Adaptive views, Atkinson Hyperlegible / serif / monospace, font size, line height, letter spacing and line measure controls.
- Focus aids: bionic word-prefix bolding and a reading focus ruler.
- Readability metrics: word count, average sentence length, estimated reading time and Flesch–Kincaid grade.
- Local neural read-aloud with Kokoro voices `am_michael`, `af_bella` and `bf_emma`: WebGPU uses `q4f16`, WASM uses `q8`. First play downloads the voice once, so it may take a little time; after that it starts faster.
- Print / Save PDF export for the adapted document.
- Documents stay on the user's device and are not uploaded to a ClearRead backend.

### Money Plan

Education cost and free-help planning in one section, aligned with the GradBuddy prize track idea of helping students make informed decisions about paying for education.

Inputs: years of study, yearly tuition/fees, yearly living/books/transport, yearly grants/scholarships, yearly family contribution, loan amount, loan interest and repayment years.

Outputs: total cost, grants + family contribution, money still needed, estimated loan monthly payment, a simple verdict, a free-help checklist and a before-any-loan checklist.

**GradBuddy API status:** the calculator is local and **GradBuddy API-ready / optional**. The public GradBuddy developer page at https://uat.gradbuddy.io/developers was checked on 2026-12-25 and only showed a loading page, with no usable public endpoint, authentication or key instructions available to integrate safely. No endpoint or key was invented, and no secret is exposed in browser code. If GradBuddy partner access is provided, it should be connected through a server-side route so any key stays secret.

### Form Help

Step-by-step help for school enrolment/office forms, scholarship/free-help forms and absence notes: what common Italian form words mean, documents to prepare, a copyable simple Italian sentence to ask for help, and a final check list before sending.

### Language Help

Paste Italian school text and translate it to simple English or Urdu.

- Translator API: free MyMemory API (`api.mymemory.translated.net/get`), no key required, called from the browser only when the user presses **Translate**. Text is split into small chunks because the free API accepts small segments and has a daily limit.
- Privacy note in the UI warns users not to paste passwords or private documents, because translated text is sent to MyMemory.
- Built-in Italian school-word glossary gives English and Urdu meanings even if the free translator is unavailable or reaches its daily limit.

### Grade Plan

Enter Italian school grades from 0 to 10, choose a target average and how many future grades are coming. ClearRead shows the current average and the average needed in the next grades, including when the target is impossible with that many grades.

### Local Help

Search guidance for free books, study places/libraries, school meals, transport discounts and scholarship/Comune help. ClearRead builds a real search from the student's city/area and gives copyable Italian questions for the school office, library or Comune. It does not invent fake local listings.

## Privacy

- Reader documents and PDFs stay on the device.
- Money, form, grade and local-help checklists run locally.
- Language Help is the exception: pasted text is sent to the free MyMemory translator only after the user presses Translate.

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

AI tools were used and are disclosed here. Lovable was used to scaffold and iterate on the original React interface and client-side modules from structured prompts. Pulsar / Muse assistance was used to implement and verify later authorised changes, including the student-help top-bar expansion. SHAHZAIN directed the project, chose the sections, tested the result and made product decisions. ClearRead itself is not an AI summariser; reading documents are processed locally in the browser, and Language Help uses the disclosed MyMemory translation API only when the user presses Translate.
