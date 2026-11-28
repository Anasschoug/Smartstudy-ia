import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";
import { app, cfg } from "./firebase";

const ai = getAI(app, { backend: new GoogleAIBackend() });

export type TaskType = "summary" | "flashcards" | "explain" | "pdf" | "plan" | "exercises";

interface Task {
  heavy: boolean;
  prompt: (t: string) => string;
}

const TASKS: Record<TaskType, Task> = {
  summary:    { heavy: false, prompt: (t) => `Résume ces notes en points clairs, en français :\n\n${t}` },
  flashcards: { heavy: false, prompt: (t) => `Crée 8 flashcards (Question / Réponse) en français à partir de :\n\n${t}` },
  explain:    { heavy: false, prompt: (t) => `Explique simplement ce concept à un étudiant, en français :\n\n${t}` },
  pdf:        { heavy: true,  prompt: (t) => `Analyse en profondeur ce cours : thèmes, définitions, points clés, pièges :\n\n${t}` },
  plan:       { heavy: true,  prompt: (t) => `Construis un programme de révision complet sur 14 jours à partir de :\n\n${t}` },
  exercises:  { heavy: true,  prompt: (t) => `Génère 10 exercices complexes corrigés à partir de :\n\n${t}` },
};

// Modèles lus depuis Remote Config (changeables sans redéployer)
const lightCloud = () => cfg("light_model").asString() || "gemini-3.5-flash-lite";
const heavyCloud = () => cfg("cloud_model").asString() || "gemini-3.5-flash-lite";

// Tâches légères : Gemini Nano si dispo, sinon ce modèle cloud
const localModel = () =>
  getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: lightCloud() },
  });

// Tâches lourdes : toujours cloud
const cloudModel = () =>
  getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: { model: heavyCloud() },
  });

export async function runTask(type: TaskType, text: string) {
  const t = TASKS[type];
  const model = t.heavy ? cloudModel() : localModel();
  const result = await model.generateContent(t.prompt(text));
  return {
    text: result.response.text(),
    source:
      ((result.response as any).inferenceSource as string | undefined) ??
      (t.heavy ? "in_cloud" : "on_device"),
    heavy: t.heavy,
  };
}

export const isHeavy = (type: TaskType) => TASKS[type].heavy;