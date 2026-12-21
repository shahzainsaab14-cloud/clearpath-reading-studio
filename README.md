ClearRead

Turn dense PDFs and pasted text into calm, readable pages directly in the browser.
• Live Demo: https://clearpath-reading-studio.vercel.app/
• Source Code: https://github.com/shahzainsaab14-cloud/clearpath-reading-studio
• Hackathon: Cosmo Hacks 2026 (Middle/High School Division)

Why ClearRead

Students and families deal every day with dense school circulars, exam schedules, and science handouts packed into small fonts and tight lines. For readers with dyslexia, ADHD, or visual fatigue, fighting the layout takes more energy than understanding the content. ClearRead removes signup walls, API rate limits, and server uploads by running the reading workspace directly on the user's device.

Features

• Local PDF & text input: Upload text-based PDFs parsed client-side with pdfjs-dist (bundled with a local Vite worker import), paste raw text, or test immediately with two built-in sample documents (School Exam Circular and Cellular Respiration Handout). Empty or image-only PDFs show clear inline notices.
• Adaptive typography controls: Switch between Original and Adaptive views and tune font family (Atkinson Hyperlegible, serif, or monospace), font size (15–24px), line height (1.4–2.2), letter spacing (0–0.12em), and maximum line measure (50–78ch) on a warm paper palette (#F6F3EC background, #0F766E accent).
• Focus aids: Toggle bionic word-prefix bolding and a reading focus ruler that tracks pointer movement or arrow keys while softly dimming surrounding lines.
• Live readability telemetry: Instant client-side metrics for word count, average words per sentence, estimated reading time (200 WPM), and Flesch-Kincaid grade level.
• Local neural read-aloud: Sentence-by-sentence playback via kokoro-js (onnx-community/Kokoro-82M-v1.0-ONNX, quantized q4f16 on WebGPU or q4 on WASM) with English voice options (am_michael, af_bella, bf_emma), speed control (0.75x–1.5x), active sentence highlighting, click-to-jump navigation, and automatic fallback to window.speechSynthesis.
• Clean print & PDF export: Dedicated @media print stylesheet (Print / Save PDF) that hides UI controls and exports only the adapted document.

Privacy Note

Document text and uploaded PDFs stay strictly on the user's device and are never uploaded to a backend server. On the first read-aloud run, the browser downloads the open-source Kokoro model weights into local cache so speech inference runs client-side.

Tech Stack

• React, TypeScript, Tailwind CSS, Vite
• pdfjs-dist for client-side PDF parsing
• kokoro-js (WebGPU / WASM) + Web Speech API fallback
• Deployed on Vercel

Run Locally
↓
bash
git clone https://github.com/shahzainsaab14-cloud/clearpath-reading-studio.git
cd clearpath-reading-studio
npm install
npm run dev
⬆

AI Disclosure

This project was built with an AI-assisted workflow (vibe coding): Lovable was used to scaffold and iterate on the React interface and client-side modules from structured prompts, while product direction, accessibility controls, voice tuning, testing, and documentation were guided manually.
