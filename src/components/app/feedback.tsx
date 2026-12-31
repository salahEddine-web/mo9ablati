import { useTranslations } from "next-intl";
import { z } from "zod";

const shape = z.object({ strengths: z.array(z.string()), weaknesses: z.array(z.string()), quote: z.string(), improved: z.string() });

/** Retour sur une réponse (contenu JSON relu et vérifié). */
export function Feedback({ value, score }: { value: unknown; score: number | null }) {
  const t = useTranslations("report");
  const parsed = shape.safeParse(value);
  if (!parsed.success) return null;
  const f = parsed.data;
  return (
    <div className="space-y-3 text-sm" dir="auto">
      {score !== null && <p className="text-lg font-bold" dir="ltr">{score}/100</p>}
      {([["strengths", f.strengths], ["weaknesses", f.weaknesses]] as const).map(([key, list]) => (
        <div key={key}>
          <h4 className="font-semibold">{t(key)}</h4>
          <ul className="list-disc ps-5">{list.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </div>
      ))}
      {f.quote && (
        <div>
          <h4 className="font-semibold">{t("quote")}</h4>
          <blockquote className="border-s-2 border-primary ps-3 italic">{f.quote}</blockquote>
        </div>
      )}
      <div>
        <h4 className="font-semibold">{t("improved")}</h4>
        <p className="whitespace-pre-wrap rounded-xl bg-muted p-3">{f.improved}</p>
      </div>
    </div>
  );
}
