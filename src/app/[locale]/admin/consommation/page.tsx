import { getTranslations } from "next-intl/server";
import { Card, Empty, PageHeader } from "@/components/ui/card";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/guard";

export default async function Usage() {
  await requireAdmin();
  const t = await getTranslations();
  const rows = await db.usageLog.groupBy({
    by: ["operation", "model", "status"],
    where: { createdAt: { gte: new Date(new Date().getTime() - 30 * 86400_000) } },
    _count: true,
    _sum: { inputTokens: true, outputTokens: true, costMicroUsd: true },
  });
  const usd = (micro: number) => `${(micro / 1e6).toFixed(2)} $`;
  return (
    <div className="space-y-4">
      <PageHeader title={`${t("admin.usage")} (30 j)`} />
      {rows.length === 0 ? (
        <Empty>{t("common.empty")}</Empty>
      ) : (
        <Card className="overflow-x-auto">
          <p className="text-xs text-muted-foreground">{t("admin.cost")}</p>
          <p className="mb-4 font-display text-4xl font-semibold tracking-tight" dir="auto">{usd(rows.reduce((n, r) => n + (r._sum.costMicroUsd ?? 0), 0))}</p>
          <table className="w-full text-sm tabular-nums" dir="ltr">
            <thead>
              <tr className="text-left text-xs text-muted-foreground [&>th]:font-medium">
                <th className="px-3 py-2.5">Operation</th><th className="px-3 py-2.5">Model</th><th className="px-3 py-2.5">{t("admin.calls")}</th><th className="px-3 py-2.5">{t("admin.tokens")}</th><th className="px-3 py-2.5">{t("admin.cost")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.operation}-${r.model}-${r.status}`} className="border-t border-border">
                  <td className="px-3 py-2.5">{r.operation} {r.status !== "OK" && `(${r.status})`}</td><td className="px-3 py-2.5">{r.model}</td><td className="px-3 py-2.5">{r._count}</td>
                  <td className="px-3 py-2.5">{r._sum.inputTokens} / {r._sum.outputTokens}</td><td className="px-3 py-2.5">{usd(r._sum.costMicroUsd ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
