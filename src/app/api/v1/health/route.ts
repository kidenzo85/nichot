import { checkNeonHealth } from "@/db";
import { getSyncSettings } from "@/db/repository";
import { apiSuccess } from "@/lib/api-response";
import { getEmailServiceStatus, verifyEmailTransport } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function GET(request?: Request) {
  const params = request ? new URL(request.url).searchParams : null;
  const fresh = params?.get("fresh") === "true";
  const verifyEmail = params?.get("verifyEmail") === "true";

  const [dbHealth, sync, emailVerification] = await Promise.all([
    checkNeonHealth({ force: fresh }),
    getSyncSettings(),
    verifyEmail ? verifyEmailTransport() : Promise.resolve(null),
  ]);

  const emailStatus = getEmailServiceStatus();

  return apiSuccess({
    status: "ok",
    database: dbHealth,
    email: {
      ...emailStatus,
      ...(emailVerification
        ? {
            verified: emailVerification.ok,
            ...(emailVerification.errorCode ? { errorCode: emailVerification.errorCode } : {}),
            ...(emailVerification.error ? { error: emailVerification.error } : {}),
          }
        : {}),
    },
    sync: {
      autoSyncEnabled: sync.autoSyncEnabled,
      intervalMinutes: sync.intervalMinutes,
      lastSyncAt: sync.lastSyncAt,
      nextSyncAt: sync.nextSyncAt,
      lastStatus: sync.lastStatus,
    },
  });
}
