# Label Check

A static, mobile-first label reader for protein, fibre and total sugars. Choose any combination and set separate food and drink targets. Examples are editable personal preferences. No accounts, server, analytics or photo uploads.

## Run locally

Use Node 24 LTS (the Actions version) and npm. Development also tested on Node 26.5.1. From this folder run

```sh
npm ci
npm run dev
```

Open the printed localhost URL. Camera access requires a secure context such as localhost or HTTPS. A phone visiting an HTTP LAN address may only have photo and manual entry.

```sh
npm run typecheck
npm test
npx playwright install chromium webkit
npm run test:e2e
npm run build
npm run preview
```

Browser tests build and serve a production copy at /test-repo/ on port 4173. Stop other previews first. Screenshots go to test-results/. Test panels are synthetic. For a custom path use the same APP_BASE=/my-path/ prefix on the build and preview commands.

## Deploy on GitHub Pages

1. Create an empty public repository on GitHub, for example label-check. Leave README, license and .gitignore unchecked. Do not include personal photos or secrets.
2. From the local main branch, replace OWNER and REPOSITORY below. With a fresh remote, push once to populate the repository.

   ```sh
   git remote add origin https://github.com/OWNER/REPOSITORY.git
   git push -u origin main
   ```

3. In **Settings → Pages → Build and deployment → Source** choose **GitHub Actions**. If available before pushing, select it first.
4. In **Actions → Deploy Label Check → Run workflow** choose main and run. This also handles a first push that ran before Pages was enabled. Subsequent pushes to the default branch deploy automatically. The job installs the lockfile, checks types, runs unit tests, builds, and uploads only dist.
5. Open the github-pages deployment link in the successful workflow or Settings → Pages. Expect https://OWNER.github.io/REPOSITORY/ for a project or https://OWNER.github.io/ for a repository named OWNER.github.io. Vite reads GITHUB_REPOSITORY to select the base.

## Install and use on iPhone

Open the HTTPS site in Safari. Tap **Share → Add to Home Screen**, enable **Open as Web App** if shown, then **Add**. Launch the icon and set goals there. Safari and standalone storage can differ. Allow camera access on the first scan. Use **Choose photo** or **Enter numbers** if camera access fails.

Include all column headings. Check the selected column, units and every value against the photo. Tap the image to enlarge, scroll or pinch the page to zoom. Tap a nutrient to reveal OCR text. Correct errors or confirm each value. Mark missing or inexact values as **Not listed**. Zero is an actual reading. Enter serving size only from a printed weight or volume. The app converts mg to g and computes grams × 100 / serving size, comparing before rounding. A surplus never offsets another goal.

Use **Edit goals** to change targets or reset. Only preferences persist in localStorage. Photos and readings are held in memory until discarded. No history is saved.

## Offline use and updates

Let the first online launch finish installing the service worker. Read a clear photo while connected before going offline. The shell supports manual entry offline, and the worker, compatible WASM and language file cache on demand. Storage eviction or an update can require another online scan. If files are missing, reconnect and retry or enter numbers.

To update, test changes, commit and push the default branch. Open online, close all open app windows and site tabs, then reopen to activate a waiting update. Cache names include the app scope and content hash. Rewarm OCR after updating.

## Maintenance and limitations

- src/main.ts and state.ts own transitions and scan cancellation. views/ and styles.css render the UI. capture.ts handles media, ocr.ts drives the pinned Tesseract.js worker, parse.ts groups word boxes, nutrition.ts handles decimal comparisons and preferences.ts validates local settings.
- scripts/assets.mjs copies npm-pinned local scanner assets and renders scripts/icon.svg. Change that SVG and rebuild for new icons. Change the name in index.html, public/manifest.webmanifest and src/views. scripts/cache.mjs generates dist/sw.js from scripts/sw.js. See public/NOTICE.txt and generated license files. Check worker protocol compatibility when updating Tesseract.js.
- Recognition uses an English Latin-script model with Malay aliases. OCR can confuse g and 9, drop decimals, or misalign columns, especially on curved, bilingual, low-contrast or multi-line panels. Check each field and choose a single column. Synthetic tests do not establish real-package accuracy.
- Before relying on it in store, test Safari and Home Screen separately on a physical iPhone. Record model, iOS and browser version. Check first permission and denial, focus, glare, curved packaging, rotation, viewfinder alignment, safe areas, camera release after close/capture/backgrounding, keyboard overlap, larger text, VoiceOver, photo picker cancellation, repeat scans and airplane-mode use after warming OCR. Verify your targets persist after closing and reopening.
