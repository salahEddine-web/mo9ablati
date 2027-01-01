import { order } from "@/components/ui/card";

/** Texte révélé mot à mot ; « paced » décale chaque mot pour donner un rythme de parole. */
export function Words({ text, paced }: { text: string; paced?: boolean }) {
  return text.split(/(?<=\s)/).map((word, i) => <span key={i} className="word" style={paced ? order(i) : undefined}>{word}</span>);
}
