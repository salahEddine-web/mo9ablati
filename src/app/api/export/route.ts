import { apiUser } from "@/server/guard";
import { errorResponse } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { exportData } from "@/server/services/account";

export async function GET() {
  try {
    const user = await apiUser();
    await rateLimit(`export:${user.id}`, 10, 3600);
    return new Response(JSON.stringify(await exportData(user.id), null, 2), {
      headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="mo9ablati-donnees.json"', "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
