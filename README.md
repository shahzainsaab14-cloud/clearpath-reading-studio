# Clearpath Reading Studio

Build "ClearRead", a serious, minimalist local-first reading accessibility tool in English (no backend, no login, no external APIs). Visual system: warm paper background #F6F3EC, crisp surface #FFFFFF with subtle #E5E0D5 hairline borders, ink #18181B, muted text #57534E, single accent #0F766E. Typography: Inter for UI controls, Atkinson Hyperlegible (via Google Fonts) plus serif and monospace options for the reading pane. No marketing hero, no emojis, no gradients: open straight into a clean two-column workspace (compact 300px left control rail, collapsible drawer on mobile; wide document canvas on the right) with a compact top telemetry bar showing word count, average words per sentence, estimated reading time at 200 WPM, and Flesch-Kincaid grade level. Parse uploaded PDFs strictly client-side with pdfjs-dist using Vite worker import ("pdfjs-dist/build/pdf.worker.min.mjs?url"), handling empty or scanned image-only PDFs with inline error states. Include paste-text input and 2 dense sample documents (School Exam Circular, Cellular Respiration Handout). Controls: Original vs Adaptive view toggle, font selector, font size (15–24px), line height (1.4–2.2), letter spacing (0–0.12em), max measure (50–78ch), bionic prefix bolding toggle, and a vertical reading focus ruler tracking pointer Y or arrow keys that softly dims lines outside the active band. Split text into sentences for Web Speech API (window.speechSynthesis) read-aloud with Play/Pause/Stop, speed (0.75x, 1x, 1.25x, 1.5x), active sentence highlight, and click-to-jump. Add a @media print stylesheet and "Print / Save PDF" button hiding UI chrome to export only the adapted document.

The user has very few credits left: build it efficiently in one pass, without extra features.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://clearpath-reading-studio.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b680df61-b873-4a80-b61b-bb5c4d5a11ca).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
