import { useTranslations } from "next-intl";
import { Card, Subtitle } from "@/components/ui/card";
import type { Summary } from "@/lib/presence";

export function Presence({ value }: { value: Summary }) {
  const t = useTranslations("presence");
  const { camera, speech, tips, seconds } = value;
  const facts = [
    { key: "seconds", text: t("sec", { n: seconds }) },
    ...(speech ? [{ key: "pace", text: t("wpm", { n: speech.wordsPerMinute }) }, { key: "fillers", text: String(speech.fillers) }] : []),
  ] as const;
  return (
    <Card className="space-y-4">
      <Subtitle>{t("title")}</Subtitle>
      {camera &&
        (["looking", "framed", "moving"] as const).map((k) => (
          <div key={k}>
            <div className="flex justify-between gap-3 text-sm">
              <span>{t(k)}</span>
              <span dir="ltr">{camera[k]} %</span>
            </div>
            <progress className="w-full" max={100} value={camera[k]} aria-label={t(k)} />
          </div>
        ))}
      <dl className="grid gap-3 sm:grid-cols-3">
        {facts.map((f) => (
          <div key={f.key} className="rounded-2xl bg-muted p-3">
            <dt className="text-sm text-muted-foreground">{t(f.key)}</dt>
            <dd className="text-xl font-bold">{f.text}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="mb-2 font-semibold">{t("steps")}</h3>
        {tips.length ? <ol className="list-decimal space-y-2 ps-5">{tips.map((tip) => <li key={tip}>{t(`tip_${tip}`)}</li>)}</ol> : <p>{t("good")}</p>}
      </div>
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </Card>
  );
}
