// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieStore } = vi.hoisted(() => ({
  cookieStore: new Map<string, string>(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn((name: string) => {
      const value = cookieStore.get(name);
      return value ? { name, value } : undefined;
    }),
    set: vi.fn((name: string, value: string) => {
      cookieStore.set(name, value);
    }),
    delete: vi.fn((name: string) => {
      cookieStore.delete(name);
    }),
  })),
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import { clearMemoryCache } from "@/db/memory-cache";
import { createUser, insertAnalyticsEvent } from "@/db/repository";
import { resetRateLimitsForTests } from "@/lib/anti-spam";
import {
  SESSION_COOKIE_NAME,
  hashPassword,
  signSessionToken,
} from "@/lib/auth";
import { POST as collectPost } from "@/app/api/v1/analytics/collect/route";
import {
  DELETE as adminAnalyticsDelete,
  GET as adminAnalyticsGet,
} from "@/app/api/v1/admin/analytics/route";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";

async function seedUser(id: string, email: string, role: "user" | "admin" | "super_admin") {
  const nowIso = new Date().toISOString();
  const passwordHash = await hashPassword("ValidPass2026!");
  return createUser({
    id,
    email,
    passwordHash,
    fullName: `User ${role}`,
    role,
    originCountry: "cameroun",
    targetCountry: "canada",
    profession: "Ingénieur",
    experienceYears: 4,
    languages: ["Français"],
    cvCredits: 0,
    hasAllAccessPass: role !== "user",
    unlockedProgramSlugs: [],
    emailVerified: true,
    emailVerifiedAt: nowIso,
    verificationTokenHash: null,
    verificationTokenExpiresAt: null,
    verificationSentAt: null,
    verificationAttempts: 0,
    verificationResendCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
}

describe("Analytics API routes & Admin RBAC", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    clearMemoryCache();
    resetRateLimitsForTests();
    cookieStore.clear();
  });

  it("accepte les visites/actions valides sur /collect, filtre les bots et exclut /admin", async () => {
    const validRes = await collectPost(
      new Request("https://www.nichot.com/api/v1/analytics/collect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0 Safari/537.36",
          "x-vercel-ip-country": "CM",
          "x-forwarded-for": "102.244.1.10",
        },
        body: JSON.stringify({
          eventType: "page_view",
          eventName: "page_view",
          path: "/pays/canada",
          referrer: "https://www.google.com/",
          utmSource: "google",
        }),
      })
    );
    expect(validRes.status).toBe(202);
    expect((await validRes.json()).data.accepted).toBe(true);

    const botRes = await collectPost(
      new Request("https://www.nichot.com/api/v1/analytics/collect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Googlebot/2.1 (+http://www.google.com/bot.html)",
        },
        body: JSON.stringify({
          eventType: "page_view",
          eventName: "page_view",
          path: "/pays/canada",
        }),
      })
    );
    expect(botRes.status).toBe(202);
    expect((await botRes.json()).data.reason).toBe("bot_filtered");

    const adminPathRes = await collectPost(
      new Request("https://www.nichot.com/api/v1/analytics/collect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 Chrome/131.0.0.0",
        },
        body: JSON.stringify({
          eventType: "page_view",
          eventName: "page_view",
          path: "/en/admin",
        }),
      })
    );
    expect(adminPathRes.status).toBe(202);
    expect((await adminPathRes.json()).data.reason).toBe("excluded_path");
  });

  it("protège GET/DELETE /api/v1/admin/analytics par rôle et exporte le CSV", async () => {
    const user = await seedUser("u-norm", "user@example.com", "user");
    const admin = await seedUser("u-adm", "admin@example.com", "admin");
    const superAdmin = await seedUser("u-sup", "super@example.com", "super_admin");

    // Anonymous -> 401
    expect(
      (await adminAnalyticsGet(new Request("http://localhost/api/v1/admin/analytics"))).status
    ).toBe(401);

    // Normal user -> 403
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        role: "user",
      })
    );
    expect(
      (await adminAnalyticsGet(new Request("http://localhost/api/v1/admin/analytics"))).status
    ).toBe(403);

    // Trigger a checkout simulation order to verify automatic server event tracking
    const checkoutRes = await checkoutPost(
      new Request("http://localhost/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_pro",
          productRef: "general",
          email: "buyer@example.com",
          currency: "XAF",
          paymentMethod: "simulation",
        }),
      })
    );
    expect(checkoutRes.status).toBe(201);

    // Insert an old event to test Super Admin DELETE
    await insertAnalyticsEvent({
      id: "evt-old-purge",
      eventType: "page_view",
      eventName: "page_view",
      category: "navigation",
      path: "/pays/france",
      routeGroup: "countries",
      locale: "fr",
      visitorHash: "vh-old",
      sessionId: "sess-old",
      userId: null,
      countryCode: "FR",
      referrerHost: "direct",
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      deviceType: "desktop",
      browser: "Chrome",
      os: "Windows",
      metadata: {},
      createdAt: new Date(Date.now() - 150 * 86_400_000).toISOString(),
    });

    // Standard Admin -> GET 200 (JSON + CSV), DELETE 403
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: "admin",
      })
    );

    const jsonRes = await adminAnalyticsGet(
      new Request("http://localhost/api/v1/admin/analytics?range=7d")
    );
    expect(jsonRes.status).toBe(200);
    const json = await jsonRes.json();
    expect(json.success).toBe(true);
    expect(json.data.firstParty.topActions.some((a: { eventName: string }) => a.eventName === "checkout_paid")).toBe(true);

    const csvRes = await adminAnalyticsGet(
      new Request("http://localhost/api/v1/admin/analytics?range=7d&format=csv&uiLocale=fr")
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("Content-Type")).toContain("text/csv");
    expect(csvRes.headers.get("Content-Disposition")).toContain("nichot-analytics-7d.csv");
    const csvText = await csvRes.text();
    expect(csvText).toContain("Pages vues");

    // Today & Week & Custom range queries
    const todayRes = await adminAnalyticsGet(
      new Request("http://localhost/api/v1/admin/analytics?range=today")
    );
    expect(todayRes.status).toBe(200);
    const todayJson = await todayRes.json();
    expect(todayJson.data.range).toBe("today");
    expect(todayJson.data.firstParty.quickVisitors).toBeDefined();

    const weekRes = await adminAnalyticsGet(
      new Request("http://localhost/api/v1/admin/analytics?range=week")
    );
    expect(weekRes.status).toBe(200);
    expect((await weekRes.json()).data.range).toBe("week");

    const customDate = new Date().toISOString().slice(0, 10);
    const customRes = await adminAnalyticsGet(
      new Request(
        `http://localhost/api/v1/admin/analytics?range=custom&from=${customDate}&to=${customDate}`
      )
    );
    expect(customRes.status).toBe(200);
    const customJson = await customRes.json();
    expect(customJson.data.range).toBe("custom");
    expect(customJson.data.customFrom).toBe(customDate);
    expect(customJson.data.customTo).toBe(customDate);
    expect(customJson.data.firstParty.summary.uniqueVisitors).toBeGreaterThanOrEqual(1);

    const forbiddenDel = await adminAnalyticsDelete(
      new Request("http://localhost/api/v1/admin/analytics?olderThanDays=90", {
        method: "DELETE",
      })
    );
    expect(forbiddenDel.status).toBe(403);

    // Super Admin -> DELETE 200
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: superAdmin.id,
        email: superAdmin.email,
        fullName: superAdmin.fullName,
        role: "super_admin",
      })
    );
    const okDel = await adminAnalyticsDelete(
      new Request("http://localhost/api/v1/admin/analytics?olderThanDays=90", {
        method: "DELETE",
      })
    );
    expect(okDel.status).toBe(200);
    expect((await okDel.json()).data.deletedCount).toBe(1);
  });
});
