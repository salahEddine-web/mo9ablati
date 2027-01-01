import { ArrowUpRight, Check, Quote, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";

const shape = z.object({ strengths: z.array(z.string()), weaknesses: z.array(z.string()), quote: z.string(), improved: z.string() });

/** Retour sur une réponse (contenu JSON relu et vérifié). */
export function Feedback({ value }: { value: unknown }) {
  const t = useTranslations("report");
  const parsed = shape.safeParse(value);
  if (!parsed.success) return null;
  const f = parsed.data;
  const list = (title: string, items: string[], Icon: typeof Check, color: string) => items.length > 0 && (
    <div className="space-y-2">
      <h4 className="font-semibold">{title}</h4>
      <ul className="space-y-1.5">{items.map((item, i) => <li key={i} className="flex gap-2"><Icon className={`mt-0.5 size-4 shrink-0 ${color}`} aria-hidden /><span>{item}</span></li>)}</ul>
    </div>
  );
  return (
    <div className="space-y-4" dir="auto">
      <div className="grid gap-4 sm:grid-cols-2">
        {list(t("strengths"), f.strengths, Check, "text-success")}
        {list(t("weaknesses"), f.weaknesses, ArrowUpRight, "text-chart-2 rtl:-scale-x-100")}
      </div>
      {f.quote && (
        <div className="space-y-2">
          <h4 className="font-semibold">{t("quote")}</h4>
          <blockquote className="flex gap-2 text-muted-foreground"><Quote className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /><span className="italic">{f.quote}</span></blockquote>
        </div>
      )}
      <div className="space-y-2 rounded-2xl bg-soft p-4">
        <h4 className="flex items-center gap-2 font-semibold text-primary"><Sparkles className="size-4" aria-hidden />{t("improved")}</h4>
        <p className="whitespace-pre-wrap leading-relaxed">{f.improved}</p>
      </div>
    </div>
  );
}
