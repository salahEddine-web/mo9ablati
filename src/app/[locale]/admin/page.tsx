import { getTranslations } from "next-intl/server";
import { toggleDisabled, toggleRole } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Badge, Card, PageHeader } from "@/components/ui/card";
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
    <div className="space-y-3">
      <PageHeader title={t("admin.users")} />
      {users.map((u) => (
        <Card key={u.id} className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p dir="ltr">{u.email}</p>
            <Badge>{t(`opt.${u.role}`)}</Badge> <span className="text-sm text-muted-foreground">{u._count.interviews}</span>
          </div>
          {u.id !== me.id && (
            <div className="flex flex-wrap gap-2">
              <form action={toggleRole}><input type="hidden" name="id" value={u.id} /><Button variant="outline">{t("admin.role")}</Button></form>
              <form action={toggleDisabled}><input type="hidden" name="id" value={u.id} /><Button variant="danger">{t(u.disabledAt ? "admin.enable" : "admin.disable")}</Button></form>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
