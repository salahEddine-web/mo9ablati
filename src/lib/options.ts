export const UI_LOCALES = ["fr", "ar", "en"] as const;
export const LANGUAGES = ["FR", "AR", "DARIJA", "EN"] as const;
export const EDUCATION = ["BAC", "BAC_2", "BAC_3", "BAC_5", "DOCTORAT", "AUTRE"] as const;
export const EXPERIENCE = ["NONE", "LESS_THAN_1", "FROM_1_TO_3", "FROM_3_TO_5", "MORE_THAN_5"] as const;
export const TYPES = ["RH", "TECHNIQUE", "COMPORTEMENTAL", "MIXTE"] as const;
export const DIFFICULTIES = ["DEBUTANT", "INTERMEDIAIRE", "AVANCE"] as const;
export const STYLES = ["BIENVEILLANT", "NEUTRE", "EXIGEANT"] as const;
export const MODES = ["TEXT", "VOICE"] as const;
export const DURATIONS = [5, 10, 15] as const;
export const EXERCISES = ["QUESTION", "PRESENTATION", "DEFAUTS", "SALAIRE", "STAR"] as const;
export const CRITERIA = ["relevance", "clarity", "structure", "examples", "motivation", "technical"] as const;
export const TAGS = ["pertinence", "clarte", "structure", "exemples", "motivation", "technique", "presentation", "salaire", "defauts", "stress"] as const;

export type Language = (typeof LANGUAGES)[number];
export type Criterion = (typeof CRITERIA)[number];
export type Tag = (typeof TAGS)[number];
export type Exercise = (typeof EXERCISES)[number];

export const SPEECH_LANG: Record<Language, string> = { FR: "fr-FR", AR: "ar-MA", DARIJA: "ar-MA", EN: "en-US" };

export function exerciseForTag(tag: string | undefined): Exercise {
  if (tag === "exemples" || tag === "structure") return "STAR";
  if (tag === "salaire") return "SALAIRE";
  if (tag === "defauts") return "DEFAUTS";
  if (tag === "presentation" || tag === "clarte") return "PRESENTATION";
  return "QUESTION";
}
