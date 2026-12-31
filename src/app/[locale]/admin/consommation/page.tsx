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
    <div className="space-y-3">
      <PageHeader title={`${t("admin.usage")} (30 j)`} />
      {rows.length === 0 ? (
        <Empty>{t("common.empty")}</Empty>
      ) : (
        <Card className="overflow-x-auto">
          <p className="mb-3 font-bold">{t("admin.cost")} : <span dir="ltr">{usd(rows.reduce((n, r) => n + (r._sum.costMicroUsd ?? 0), 0))}</span></p>
          <table className="w-full text-sm" dir="ltr">
            <thead>
              <tr className="text-left">
                <th className="p-1">Operation</th><th className="p-1">Model</th><th className="p-1">{t("admin.calls")}</th><th className="p-1">{t("admin.tokens")}</th><th className="p-1">{t("admin.cost")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.operation}-${r.model}-${r.status}`} className="border-t border-border">
                  <td className="p-1">{r.operation} {r.status !== "OK" && `(${r.status})`}</td><td className="p-1">{r.model}</td><td className="p-1">{r._count}</td>
                  <td className="p-1">{r._sum.inputTokens} / {r._sum.outputTokens}</td><td className="p-1">{usd(r._sum.costMicroUsd ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
