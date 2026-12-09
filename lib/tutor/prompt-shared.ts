// Client-safe constants shared by the tutor prompt (server) and chat UI (client).
export const MODES = ["beginner", "simple", "steps", "exam", "concept", "quiz"] as const;
export type Mode = (typeof MODES)[number];
export const MODE_LABEL: Record<Mode, string> = { beginner: "Beginner", simple: "Simple", steps: "Step-by-Step", exam: "Exam", concept: "Conceptual", quiz: "Quiz Me" };
export interface PageContext { chapter?: number; lesson?: string; formulaId?: string; questionId?: string; label?: string }
