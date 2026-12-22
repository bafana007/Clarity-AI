# Clarity — AI-powered personal organiser

Clarity turns unstructured notes into a short summary, key points and actionable tasks, then keeps those tasks together in one workspace.

The app opens on a public landing page with Firebase email/password sign-in and account creation. Each signed-in account has its own workspace, synced through Firebase Realtime Database.

## Features

- Paste meeting notes, voice-note transcripts, study notes or a brain dump.
- Upload an image (PNG, JPG, WebP, HEIC) and extract text from handwritten notes, screenshots, scanned documents, diagrams and tables, then summarise the extracted information.
- Dictate notes directly in supported browsers, with live transcription into the note editor.
- Generate a concise summary and key points.
- Extract action items with an owner, due date, priority and project when the source text provides that information.
- Keep tasks from every note in one list. Mark tasks complete, delete them, filter by due date/status and search.
- Overview dashboard for due-today, overdue and completion stats.
- Project pulse and notes library.
- Automatically saves a user-scoped local copy and syncs workspace data to Firebase Realtime Database when signed in.
- Responsive dark-blue interface inspired by the supplied visual reference.

## Run locally

Requirements: Node.js 18+.

```bash
npm install
npm run dev
```

Before starting the app, configure Firebase as described below. Then open the Vite URL shown in the terminal (normally `http://localhost:5173`).

### Configure Firebase authentication and workspace sync

1. Create a Firebase project and register a web app.
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create a **Realtime Database** for the project.
4. Copy `.env.example` to `.env` and fill in the Firebase web app settings (`VITE_FIREBASE_*`). These browser-visible Firebase settings are not secrets; access control must be enforced by Firebase rules.
5. In **Realtime Database → Rules**, replace any existing rules (especially test-mode/public rules) with the contents of [`database.rules.json`](./database.rules.json), then publish them. The rules deny access by default and allow an authenticated user to read or write only their own `users/<uid>` path. The file in this repository does not change the live Firebase rules until you publish it in the console.

**Do not use the app with existing user data until these rules are published and verified in Firebase.** Client-side UID paths and local account separation are not a security boundary by themselves; the published database rules enforce access between accounts.

The Gemini API key belongs only in `.env` as `GEMINI_API_KEY`; never put it in a `VITE_` variable or commit `.env`.
The API uses `gemini-3.5-flash-lite` for text and image analysis by default. Set `GEMINI_MODEL` in `.env` only if you want to use another model available to your API key.

The app works immediately in **local smart mode** using a lightweight browser-side extractor. For live AI-powered analysis, run the API server as well:

```bash
cp .env.example .env
# Add your Gemini API key to .env
npm run server
```

Then keep both the Vite dev server and API server running. Vite proxies `/api` requests to `http://localhost:4000`.

### Enable Gemini AI

1. Create an API key in Google AI Studio.
2. Put it in `.env` as `GEMINI_API_KEY=...`.
3. Restart `npm run server`.

The key is read only by the Express server. Do not put it in a `VITE_` variable or commit your `.env` file.

## Production build / deployment

```bash
npm run build
npm start
```

The Express server serves the production `dist` folder and the `/api/analyze` endpoint on the same port. On Render, use:

- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variable: `GEMINI_API_KEY` (optional, but required for live Gemini analysis)

Set the Render health check path to `/api/health`.

## Deploy to Netlify

1. Link this repo to a Netlify site (or connect it if already linked).
2. In Netlify, go to **Site settings → Build & deploy → Environment → Environment variables** and add:
   - `GEMINI_API_KEY` — your Gemini API key (required for live AI analysis; server-side only)
   - `GEMINI_MODEL` — optional, defaults to `gemini-3.5-flash-lite` for text and image analysis
3. Netlify builds with `npm run build`, publishes `dist/`, and runs functions from `netlify/functions/`.
4. The `netlify.toml` redirects `/api/extract` (and `/api/analyze`, `/api/analyze-image`, `/api/health`) to the corresponding Netlify Function.
5. Trigger a new deploy.

No API key is stored in the repo; `.env` is gitignored and never committed.

## Data and privacy

Signed-in workspace data is synced to the configured Firebase Realtime Database under the user’s UID and cached in browser storage under that account. The Realtime Database rules must be applied as described above; do not deploy with public read/write rules. If Gemini is configured, text submitted for analysis is sent to Google's Gemini API through your server. Images uploaded for text extraction are likewise sent to Gemini through your server. Do not paste passwords, private credentials or other highly sensitive information.

Voice dictation uses the browser's built-in speech recognition when available and may send audio to that browser's speech service for transcription. Microphone permission is required; unsupported browsers can still use typed or pasted notes.

## Project structure

```text
clarity-ai-organizer/
├── server.js
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx
    ├── main.jsx
    └── styles.css
```
