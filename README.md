# SmartStudy AI

**Your personal AI study companion — powered by Firebase AI Logic hybrid inference.**

SmartStudy AI helps students explain course topics, summarize notes, generate flashcards, create practice quizzes and plan revision sessions. It prefers Chrome's on-device model when available and falls back to a cloud-hosted Gemini model through Firebase AI Logic.

## Challenge alignment

- **Required platform:** Web (Chrome desktop).
- **Hybrid inference:** `getGenerativeModel(..., { mode: InferenceMode.PREFER_ON_DEVICE })`.
- **On-device initialization:** `initializeDeviceModel()` is called after the student clicks Generate.
- **Cloud fallback:** configured through Firebase AI Logic's `PREFER_ON_DEVICE` mode.
- **Runtime proof:** the app displays `result.response.inferenceSource` as `On-device` or `Cloud`.
- **App Check:** debug provider for local development; reCAPTCHA v3 provider can be configured for production.
- **Firebase products:** Authentication (Google sign-in), Firestore (per-user study history), Remote Config (welcome message).
- **Open source:** MIT license included.

## Important platform limitation

Web on-device inference through Firebase AI Logic currently requires Chrome desktop 139+ and a compatible local Prompt API model. The local model may not be available on every device. The hybrid SDK falls back to cloud inference when configured and available. Local hybrid inference supports single-turn text prompts; it does not currently support multi-turn chat or direct PDF/audio/video input. For that reason, SmartStudy uses independent study actions and asks users to paste text extracted from their course documents.

## Requirements

- Node.js 20+
- npm
- Google Chrome desktop 139+
- A Firebase project
- A Firebase Web App registered in that project

## 1. Install

```bash
npm install
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

## 2. Configure Firebase

1. Open https://console.firebase.google.com/
2. Create a project (or use an existing one).
3. Add a Web app and copy its Firebase configuration.
4. In **AI Services → AI Logic**, select **Get started**.
5. Choose **Gemini Developer API** if it is available for your project and region.
6. Enable Firebase AI Logic and follow the console setup for App Check.
7. Enable **Authentication → Google** sign-in provider.
8. Create a **Cloud Firestore** database.
9. Open **Project settings → General → Your apps** and copy the web config into `.env.local`.

Fill these variables:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_APPCHECK_DEBUG=true
VITE_RECAPTCHA_V3_SITE_KEY=
VITE_CLOUD_MODEL=gemini-3.8-flash
```

Use a cloud model that is currently enabled for your Firebase AI Logic provider. Model availability and quotas can vary by provider, region and date.

## 3. Configure App Check for local development

The development build enables Firebase's App Check debug provider when `VITE_APPCHECK_DEBUG=true`.

1. Run the app locally.
2. Open the browser developer console.
3. Copy the App Check debug token printed by Firebase.
4. In Firebase Console, go to **Security → App Check → Apps → Manage debug tokens**.
5. Register the token for your web app.

Never commit a debug token or publish a debug build. For production, set `VITE_APPCHECK_DEBUG=false`, configure a reCAPTCHA v3 site key in `VITE_RECAPTCHA_V3_SITE_KEY`, and register the production App Check provider in Firebase Console.

## 4. Configure Firestore rules

In Firebase Console → Firestore Database → Rules, paste the contents of `firestore.rules` and publish. These rules restrict each student's study history to their own authenticated account.

## 5. Enable Chrome's on-device model

1. Use Chrome desktop version 139 or later.
2. Open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`.
3. Enable the flag if it is available in your Chrome build.
4. Restart Chrome.
5. The first model initialization may download model files and take several minutes. Hardware, region, Chrome channel and availability can affect support.

The app can still use cloud inference when the on-device model is not available, provided Firebase AI Logic and network access are configured.

## 6. Run locally

```bash
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173) in Chrome.

## 7. Build

```bash
npm run build
```

The production files are generated in `dist/`.

## 8. Deploy for free with Firebase Hosting

Firebase Hosting has a no-cost Spark plan quota. Firebase AI Logic, Firestore and other products have their own quotas and may have billing requirements depending on provider and usage. Check current pricing before launch.

1. Install Firebase CLI:

```bash
npm install -g firebase-tools
```

2. Sign in:

```bash
firebase login
```

3. Select your Firebase project:

```bash
firebase use --add
```

4. Build and deploy:

```bash
npm run build
firebase deploy --only hosting
```

Firebase will print the public URL, normally:

`https://YOUR_PROJECT_ID.web.app`

The actual URL does not exist until you create/select your Firebase project and deploy.

## Demo walkthrough (under 3 minutes)

1. Open SmartStudy AI in Chrome desktop.
2. Show the AI Tutor and paste a short course excerpt.
3. Click Generate and show the returned `On-device` or `Cloud` source badge.
4. Generate a summary or flashcards using a separate single-turn request.
5. Explain that on compatible Chrome devices the app prefers local inference; otherwise Firebase AI Logic routes to the configured cloud fallback.
6. Sign in with Google and show the saved study session.
7. Keep the video under 3 minutes and add English narration or subtitles.

## Repository checklist before submission

- [ ] Replace all Firebase placeholders with your own configuration.
- [ ] Confirm Firebase AI Logic is enabled and App Check is enforced.
- [ ] Test a request that returns `ON_DEVICE` on a compatible Chrome device.
- [ ] Test cloud fallback on a device without the local model (with internet).
- [ ] Test Google Authentication and Firestore history.
- [ ] Deploy and add the public Firebase Hosting URL.
- [ ] Push the complete repository to a public GitHub or GitLab repository.
- [ ] Confirm the MIT license is visible at repository root.
- [ ] Record and publish an English demo video on YouTube (maximum 3 minutes).

## Security notes

- Do not commit `.env.local`, debug tokens, private keys or credentials.
- Firebase web configuration is not a secret; App Check and Firestore Security Rules are still required.
- Never publish the App Check debug token or use the debug provider in production.
- The AI output is a study aid; students should verify important facts against their course material.

## License

MIT — see [LICENSE](LICENSE).
