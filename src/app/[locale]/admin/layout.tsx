import { requireAdmin } from "@/server/guard";

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  await requireAdmin((await params).locale);
  return children;
}
