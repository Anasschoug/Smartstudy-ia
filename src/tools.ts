import type { LucideIcon } from "lucide-react";
import { FileText, Layers, Lightbulb, Search, CalendarDays, PenLine } from "lucide-react";
import type { TaskType } from "./ai";

export interface Tool {
  key: TaskType;
  title: string;
  desc: string;
  icon: LucideIcon;
  color: string;
  heavy: boolean;
}

export const TOOLS: Tool[] = [
  { key: "summary", title: "Résumer une note", desc: "Points clés de tes notes, sur ton appareil.", icon: FileText, color: "violet", heavy: false },
  { key: "flashcards", title: "Flashcards", desc: "Questions / réponses pour réviser, en local.", icon: Layers, color: "blue", heavy: false },
  { key: "explain", title: "Expliquer un concept", desc: "Une explication simple et claire, en local.", icon: Lightbulb, color: "orange", heavy: false },
  { key: "pdf", title: "Analyser un cours", desc: "Analyse approfondie d'un long cours ou PDF (cloud).", icon: Search, color: "green", heavy: true },
  { key: "plan", title: "Plan de révision", desc: "Programme complet sur 14 jours (cloud).", icon: CalendarDays, color: "pink", heavy: true },
  { key: "exercises", title: "Exercices complexes", desc: "10 exercices corrigés, niveau examen (cloud).", icon: PenLine, color: "violet", heavy: true },
];