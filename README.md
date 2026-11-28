# SmartStudy AI

**An AI study companion that works offline: on-device Gemini Nano for light tasks, cloud Gemini for heavy ones, through a single SDK (Firebase AI Logic Hybrid Inference).**

- 🌐 **Live app:** https://smartstudy-ai-38036.web.app
- 🎥 **Demo video:** [▶ Watch on YouTube](https://youtu.be/nEn_cnea_H4)
- 📦 **Platform:** Web (Chrome desktop)

## The problem

Students often study with an unstable or expensive internet connection, yet most AI study tools need the cloud for everything. SmartStudy AI runs light tasks directly on the device when a local model is available (offline, private, free) and only uses the cloud for heavy analysis.

## Features

| Feature | Mode | Where it runs |
|---|---|---|
| Summarize a note | `PREFER_ON_DEVICE` | Gemini Nano, cloud fallback |
| Generate flashcards | `PREFER_ON_DEVICE` | Gemini Nano, cloud fallback |
| Explain a concept | `PREFER_ON_DEVICE` | Gemini Nano, cloud fallback |
| Analyze a long course / PDF | `ONLY_IN_CLOUD` | Cloud |
| 14-day revision plan | `ONLY_IN_CLOUD` | Cloud |
| Complex exercises with solutions | `ONLY_IN_CLOUD` | Cloud |

Other behavior:
- Every result shows a badge: **Local · Gemini Nano** or **Cloud**, so the routing is visible.
- Offline, heavy tasks display a clear message instead of failing silently.
- Light tasks are limited to a configurable number of characters (Remote Config) to stay within on-device limits.
- PDFs are read in the browser (`pdfjs-dist`) and their text is sent to the model.
- Each generation is saved to the student's private history in Firestore.

## How Firebase AI Logic is used

The hybrid logic lives in [`src/ai.ts`](src/ai.ts):

```ts
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";

const ai = getAI(app, { backend: new GoogleAIBackend() });

// Light tasks: on-device if Gemini Nano is available, otherwise cloud
const localModel = () =>
  getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: lightCloud() },
  });

// Heavy tasks: always cloud
const cloudModel = () =>
  getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: { model: heavyCloud() },
  });

const result = await model.generateContent(prompt);
```

The app reads the inference source from the response to display the Local / Cloud badge.

## Firebase products used

| Product | Usage |
|---|---|
| **Firebase AI Logic** | Hybrid inference (on-device + cloud) |
| **App Check** | reCAPTCHA Enterprise provider (`src/firebase.ts`); debug provider only in development builds |
| **Authentication** | Google sign-in |
| **Firestore** | Per-user study history |
| **Remote Config** | `cloud_model`, `light_model`, `max_local_chars` (change without redeploying) |
| **Hosting** | Public deployment |

## Tech stack

React 18, TypeScript, Vite, Firebase JS SDK, `pdfjs-dist`, `lucide-react`.

## Run it locally

Requirements: Node.js 20+, npm, Chrome desktop.

```bash
git clone https://github.com/Anasschoug/Smartstudy-ia.git
cd Smartstudy-ia
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
```

Fill `.env.local` with your Firebase web config:

```env
VITE_API_KEY=
VITE_AUTH_DOMAIN=
VITE_PROJECT_ID=
VITE_STORAGE_BUCKET=
VITE_MESSAGING_SENDER_ID=
VITE_APP_ID=
VITE_RECAPTCHA_KEY=
VITE_APPCHECK_DEBUG=true
```

Then:

```bash
npm run dev
```

### Firebase setup

1. Create a Firebase project and register a **Web app**.
2. **AI Logic** → Get started → choose the **Gemini Developer API**.
3. **Authentication** → enable **Google**.
4. **Firestore** → create a database and publish these rules:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /studyItems/{id} {
         allow create: if request.auth != null && request.resource.data.uid == request.auth.uid;
         allow read, delete: if request.auth != null && resource.data.uid == request.auth.uid;
       }
     }
   }
   ```
5. **Remote Config** → create `cloud_model`, `light_model` (a currently available Gemini model name) and `max_local_chars` (e.g. `4000`), then publish.
6. **App Check** → register the web app with reCAPTCHA Enterprise and put the site key in `VITE_RECAPTCHA_KEY`.

### App Check in local development

With `VITE_APPCHECK_DEBUG=true`, `npm run dev` prints an App Check debug token in the browser console. Register it in Firebase Console → App Check → Apps → Manage debug tokens. The debug provider is enabled **only** when `import.meta.env.DEV` is true, so it can never be active in a production build.

> The public deployment keeps App Check initialized and in monitoring mode (not enforced) so that reviewers can use the app from any browser or device without being blocked by a low reCAPTCHA score.

### Using Gemini Nano in Chrome

Light tasks run on-device only on **Chrome desktop** with the local model installed (`chrome://components` → *Optimization Guide On Device Model* → Check for update). Without the model, or on mobile and other browsers, the same SDK falls back to the cloud automatically and the badge shows **Cloud**.

## Deploy (free, Firebase Hosting)

```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy --only hosting
```

## Project structure

```
src/
  ai.ts          Firebase AI Logic hybrid inference (on-device / cloud)
  firebase.ts    Firebase init: App Check, Auth, Firestore, Remote Config
  App.tsx        Interface and navigation
  tools.ts       Definition of the six study tools
  HistoryRow.tsx History list item
  pdf.ts         In-browser PDF text extraction
```

## Security notes

- Never commit `.env.local` or `.env.production`; use `.env.example`.
- Firebase web config is not secret; Firestore rules and App Check protect the data and the AI.
- AI output is a study aid: verify important facts against your course material.

## License

Apache License 2.0, see [LICENSE](LICENSE).