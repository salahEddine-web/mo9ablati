import { getTranslations } from "next-intl/server";
import { toggleDisabled, toggleRole } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Badge, Card, order, PageHeader } from "@/components/ui/card";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/guard";

export default async function Users() {
  const me = await requireAdmin();
  const t = await getTranslations();
  // Aucun contenu (CV, réponses) n'est exposé à l'administration.
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, email: true, role: true, disabledAt: true, _count: { select: { interviews: true } } },
  });
  return (
    <div className="space-y-4">
      <PageHeader title={t("admin.users")} subtitle={String(users.length)} />
      <Card className="divide-y divide-border py-1 sm:py-1">
      {users.map((u, i) => (
        <div key={u.id} className="rise flex flex-wrap items-center gap-3 py-3.5" style={order(Math.min(i, 10))}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-soft text-xs font-semibold uppercase text-primary" aria-hidden>{u.email.slice(0, 2)}</span>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate font-medium" dir="ltr">{u.email}</p>
            <p className="flex flex-wrap gap-1.5"><Badge tone={u.role === "ADMIN" ? "primary" : "neutral"}>{t(`opt.${u.role}`)}</Badge><Badge>{t("dash.count", { n: u._count.interviews })}</Badge></p>
          </div>
          {u.id !== me.id && (
            <div className="flex flex-wrap gap-2">
              <form action={toggleRole}><input type="hidden" name="id" value={u.id} /><Button variant="outline">{t("admin.role")}</Button></form>
              <form action={toggleDisabled}><input type="hidden" name="id" value={u.id} /><Button variant="danger">{t(u.disabledAt ? "admin.enable" : "admin.disable")}</Button></form>
            </div>
          )}
        </div>
      ))}
      </Card>
    </div>
  );
}
