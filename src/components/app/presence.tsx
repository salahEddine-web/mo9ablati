import { ScanFace } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card, CardHeader, Meter } from "@/components/ui/card";
import type { Summary } from "@/lib/presence";

export function Presence({ value }: { value: Summary }) {
  const t = useTranslations("presence");
  const { camera, speech, tips, seconds } = value;
  const facts = [
    { key: "seconds", text: t("sec", { n: seconds }) },
    ...(speech ? [{ key: "pace", text: t("wpm", { n: speech.wordsPerMinute }) }, { key: "fillers", text: String(speech.fillers) }] : []),
  ] as const;
  return (
    <Card className="space-y-5">
      <CardHeader title={t("title")} icon={ScanFace} />
      {camera && (
        <div className="grid gap-4 md:grid-cols-3">
          {(["looking", "framed", "moving"] as const).map((k, i) => <Meter key={k} label={t(k)} value={camera[k]} text={`${camera[k]} %`} i={i * 2} />)}
        </div>
      )}
      <dl className="grid gap-3 sm:grid-cols-3">
        {facts.map((f) => (
          <div key={f.key} className="rounded-2xl bg-muted p-4">
            <dt className="text-sm text-muted-foreground">{t(f.key)}</dt>
            <dd className="font-display text-2xl font-semibold">{f.text}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="mb-3 font-semibold">{t("steps")}</h3>
        {tips.length ? (
          <ol className="space-y-2.5">{tips.map((tip, i) => <li key={tip} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-soft text-xs font-semibold text-primary">{i + 1}</span><span>{t(`tip_${tip}`)}</span></li>)}</ol>
        ) : <p>{t("good")}</p>}
      </div>
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </Card>
  );
}
