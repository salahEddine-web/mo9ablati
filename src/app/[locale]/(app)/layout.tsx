import { requireUser } from "@/server/guard";

export default async function Protected({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  await requireUser((await params).locale);
  return children;
}
