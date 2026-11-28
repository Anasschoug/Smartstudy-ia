import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider  } from "firebase/app-check";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import {
  getFirestore, collection, addDoc, query, where, getDocs, serverTimestamp,
} from "firebase/firestore";
import { getRemoteConfig, fetchAndActivate, getValue } from "firebase/remote-config";

const app = initializeApp({
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: import.meta.env.VITE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_APP_ID,
});

// Le debug n'est actif qu'en développement (npm run dev), jamais dans le build publié
if (import.meta.env.DEV && import.meta.env.VITE_APPCHECK_DEBUG === "true") {
  (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

const siteKey = import.meta.env.VITE_RECAPTCHA_KEY;
if (siteKey) {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });
} else {
  console.warn("VITE_RECAPTCHA_KEY manquante : App Check désactivé");
}

export { app };
export const auth = getAuth(app);
export const db = getFirestore(app);
export const login = () => signInWithPopup(auth, new GoogleAuthProvider());

export const rc = getRemoteConfig(app);
rc.settings.minimumFetchIntervalMillis = 60000;
rc.defaultConfig = {
  cloud_model: "gemini-3.5-flash-lite",
  light_model: "gemini-3.5-flash-lite",
  max_local_chars: 4000,
};
export const loadConfig = () => fetchAndActivate(rc);
export const cfg = (k: string) => getValue(rc, k);

export async function saveItem(
  uid: string, type: string, input: string, output: string, source: string
) {
  await addDoc(collection(db, "studyItems"), {
    uid, type, input, output, source, createdAt: serverTimestamp(),
  });
}

export interface StudyItem {
  id: string;
  type: string;
  output: string;
  source: string;
  createdAt?: { seconds: number } | null;
}

export async function listItems(uid: string): Promise<StudyItem[]> {
  const q = query(collection(db, "studyItems"), where("uid", "==", uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<StudyItem, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}