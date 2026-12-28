# ClearStudent

**Division: Middle/High School Division**

ClearStudent turns dense PDFs and pasted text into calm, readable pages directly in the browser, then helps students with the next school-life problems around those documents: money, forms, grades and local help. The home main spot is **GradBuddy Money Plan** (real US college costs, grants and loan plan), with a big **Neurodivergent? Click here** section opening adaptive Read. The five tools are one connected student plan with next-step links and a student-plan summary bar. There is no translation tool or dictionary-summary section; the header language selector only changes ClearStudent interface text using built-in dictionaries. The interface uses one calm teal system across the header, section top bar, cards, inputs and buttons, with larger tap targets and a clean mobile layout.

- Live demo: https://clearpath-reading-studio.vercel.app/
- Source code: https://github.com/shahzainsaab14-cloud/clearpath-reading-studio
- Hackathon: Cosmo Hacks 2026

## Theme fit

Cosmo Hacks 2026 theme is **Tech for Student & Community Life**: solving a local problem in school or community.

In my school, students and families receive dense PDFs, circulars, forms and cost information that are hard to read and hard to act on, especially for readers with dyslexia, ADHD or visual fatigue, and for families who do not read Italian easily. ClearStudent solves this local school problem in one simple top bar:

**Money Plan (GradBuddy) | Read | Form Help | Local Help | Grade Plan**

## Features

### Read

- Local PDF and text input: upload text-based PDFs parsed client-side with pdfjs-dist, paste raw text, or use two built-in sample documents. Empty or image-only PDFs show clear inline notices.
- Adaptive typography: Original and Adaptive views, Atkinson Hyperlegible / serif / monospace, font size, line height, letter spacing and line measure controls.
- Focus aids: bionic word-prefix bolding and a reading focus ruler.
- Readability metrics: word count, average sentence length, estimated reading time and Flesch–Kincaid grade.
- Local Piper read-aloud by default (browser voice fallback; no Piper voice for Urdu, Punjabi or Hindi). First play may download the used voice once, then it is cached on the device.
- Print / Save PDF export for the adapted document.
- Documents stay on the user's device and are not uploaded to a ClearStudent backend.
- **Mini-Clear** (Explain simple, in every section): paste one hard sentence and press **Ask Mini-Clear** to get easy words in the selected interface language, max 20 explains/day per person. Only that sentence is sent, only on click, to a Cloudflare Worker (`cloudflare/explain-worker.js`) using the free Workers AI allocation (`@cf/zai-org/glm-4.7-flash`, AI binding, no key in the browser). CORS is limited to the ClearStudent site and localhost, with size, 10/minute and best-effort 20/day/IP limits.

### Money Plan

GradBuddy is the main Money Plan mode, with Simple Local Budget for other schools/countries. Education cost and free-help planning in one section, aligned with the GradBuddy prize track idea of helping students make informed decisions about paying for education.

Inputs: years of study, yearly tuition/fees, yearly living/books/transport, yearly grants/scholarships, yearly family contribution, loan amount, loan interest and repayment years.

Outputs: total cost, grants + family contribution, money still needed, estimated loan monthly payment, a simple verdict, a free-help checklist and a before-any-loan checklist.

**GradBuddy API:** Money Plan also uses the real GradBuddy Plan API. The student enters a US college name/ID, major, US state, family income and optional family/work contributions, then presses **Get GradBuddy Plan**. ClearStudent sends `POST https://plan.gradbuddy.io/v1/plan` with `partner: "clearread"` from the browser; no API key or payment is needed. ClearStudent shows GradBuddy's explanation, estimated yearly cost/grants, total borrowed, suggested monthly payment and the signed `link.url` to the full plan. Family income is sent to GradBuddy only after that button press and is not stored by ClearStudent; GradBuddy states it is used only to estimate grants and is not kept in the response, share link or logs. If GradBuddy errors or times out, ClearStudent says so honestly and the local calculator above still works.

### Form Help

Step-by-step help for school enrolment/office forms, scholarship/free-help forms and absence notes, with a searchable country selector. Italian words and documents (for example codice fiscale and ISEE) appear only when Italy is selected; other countries get a general checklist in the selected site language, a well-known local ID term with a caution where one is safe to name (for example Pakistan B-Form/CNIC), and a copyable sentence to ask for help. Changing the site language follows that language's country until the user picks a country by hand. It is a general checklist, not legal advice.

### Grade Plan

Enter Italian school grades from 0 to 10, choose a target average and how many future grades are coming. ClearStudent shows the current average and the average needed in the next grades, including when the target is impossible with that many grades.

### Local Help

Search guidance for free books, study places/libraries, school meals, transport discounts and scholarship/city hall help. ClearStudent builds a real search from the student's city/area and gives copyable Italian questions for the school office, library or city hall. It does not invent fake local listings.

## Privacy

- Reader documents and PDFs stay on the device.
- Local Money Plan, form, grade and local-help checklists run locally.
- GradBuddy plan numbers, including family income, are sent to GradBuddy only after the user presses **Get GradBuddy Plan**; ClearStudent does not store them.
- Mini-Clear sends only the pasted sentence to Cloudflare AI, only after the user presses **Ask Mini-Clear**; ClearStudent does not store it. Do not paste passwords or private documents.

## Tech stack

- React, TypeScript, Tailwind CSS, Vite
- pdfjs-dist for client-side PDF parsing
- Piper local voice with Web Speech API fallback
- Deployed on Vercel

## Run locally

```bash
git clone https://github.com/shahzainsaab14-cloud/clearpath-reading-studio.git
cd clearpath-reading-studio
npm install
npm run dev
```

## AI Disclosure

AI tools were used and are disclosed here. Lovable was used to scaffold and iterate on the original React interface and client-side modules from structured prompts. Pulsar / Muse assistance was used to implement and verify later authorised changes, including the student-help top-bar expansion. SHAHZAIN directed the project, chose the sections, tested the result and made product decisions. ClearStudent itself is not an AI summariser; reading documents are processed locally in the browser.


## Site-wide language

Use the Language selector in the header. It is locked to the 12 main student languages: English, Italian, Urdu, Spanish, French, German, Portuguese, Arabic, Hindi, Punjabi, Ukrainian and Chinese. Interface text uses built-in dictionaries only — no external translation API is called, and document text is never sent for translation. Urdu and Arabic use right-to-left layout.
