import { checkNeonHealth } from "@/db";
import { getSyncSettings } from "@/db/repository";
import { apiSuccess } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const [dbHealth, sync] = await Promise.all([
    checkNeonHealth(),
    getSyncSettings(),
  ]);

  return apiSuccess({
    status: "ok",
    database: dbHealth,
    sync: {
      autoSyncEnabled: sync.autoSyncEnabled,
      intervalMinutes: sync.intervalMinutes,
      lastSyncAt: sync.lastSyncAt,
      nextSyncAt: sync.nextSyncAt,
      lastStatus: sync.lastStatus,
    },
  });
}
