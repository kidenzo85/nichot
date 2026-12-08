import { checkNeonHealth } from "@/db";
import { getSyncSettings } from "@/db/repository";
import { apiSuccess } from "@/lib/api-response";
import { getEmailServiceStatus } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function GET() {
  const [dbHealth, sync] = await Promise.all([
    checkNeonHealth(),
    getSyncSettings(),
  ]);

  return apiSuccess({
    status: "ok",
    database: dbHealth,
    email: getEmailServiceStatus(),
    sync: {
      autoSyncEnabled: sync.autoSyncEnabled,
      intervalMinutes: sync.intervalMinutes,
      lastSyncAt: sync.lastSyncAt,
      nextSyncAt: sync.nextSyncAt,
      lastStatus: sync.lastStatus,
    },
  });
}
