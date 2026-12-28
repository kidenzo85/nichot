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
  headers: vi.fn(async () => new Headers({ host: "www.nichot.com" })),
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import { createUser, getSupportSettings } from "@/db/repository";
import { SESSION_COOKIE_NAME, hashPassword, signSessionToken } from "@/lib/auth";
import {
  buildWhatsAppUrl,
  formatWhatsAppPhoneDisplay,
  sanitizeWhatsAppPhone,
  validateWhatsAppPhone,
} from "@/lib/support-config";
import { GET as supportGet, PATCH as supportPatch } from "@/app/api/v1/admin/support/route";

async function seedUser(params: {
  id: string;
  email: string;
  role: "user" | "admin" | "super_admin";
}) {
  const nowIso = new Date().toISOString();
  const passwordHash = await hashPassword("SecretPass2026!");
  return createUser({
    id: params.id,
    email: params.email,
    passwordHash,
    fullName: params.role === "user" ? "Membre Test" : "Admin Support",
    role: params.role,
    originCountry: "cameroun",
    targetCountry: "canada",
    profession: "Ingénieur",
    experienceYears: 4,
    languages: ["Français"],
    cvCredits: 0,
    hasAllAccessPass: false,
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

describe("Utilitaires téléphone WhatsApp & format E.164", () => {
  it("normalise, valide et formate correctement les numéros internationaux", () => {
    expect(sanitizeWhatsAppPhone("+237 6 99 12 34 56")).toBe("+237699123456");
    expect(sanitizeWhatsAppPhone("0033 (6) 12-34-56-78")).toBe("+33612345678");

    const cm = validateWhatsAppPhone("+237 6 99 12 34 56");
    expect(cm.valid).toBe(true);
    expect(cm.normalized).toBe("+237699123456");
    expect(cm.digits).toBe("237699123456");

    expect(formatWhatsAppPhoneDisplay("+237699123456")).toBe("+237 6 99 12 34 56");
    expect(formatWhatsAppPhoneDisplay("+15145550199")).toBe("+1 514 555 0199");

    const url = buildWhatsAppUrl("+237 6 99 12 34 56", "Bonjour Nichot");
    expect(url).toBe("https://wa.me/237699123456?text=Bonjour%20Nichot");
  });

  it("rejette les numéros invalides (zéro local, lettres, trop courts ou trop longs)", () => {
    expect(validateWhatsAppPhone("").valid).toBe(false);
    expect(validateWhatsAppPhone("0612345678").valid).toBe(false);
    expect(validateWhatsAppPhone("+237 699 ABC").valid).toBe(false);
    expect(validateWhatsAppPhone("+23712").valid).toBe(false);
    expect(validateWhatsAppPhone("+12345678901234567").valid).toBe(false);
    expect(buildWhatsAppUrl("invalid")).toBeNull();
  });
});

describe("Administration Support WhatsApp (/api/v1/admin/support)", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    cookieStore.clear();
  });

  it("rejette les requêtes non authentifiées (401) et les utilisateurs simples (403)", async () => {
    const unauthGet = await supportGet();
    expect(unauthGet.status).toBe(401);

    const member = await seedUser({
      id: "user-support-member",
      email: "membre-support@exemple.com",
      role: "user",
    });
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: member.id,
        email: member.email,
        fullName: member.fullName,
        role: "user",
      })
    );

    expect((await supportGet()).status).toBe(403);

    const forbiddenPatch = await supportPatch(
      new Request("http://localhost/api/v1/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_support",
          whatsappEnabled: true,
          whatsappPhone: "+237699123456",
        }),
      })
    );
    expect(forbiddenPatch.status).toBe(403);
  });

  it("valide le numéro, enregistre la configuration WhatsApp et permet la réinitialisation des textes", async () => {
    const admin = await seedUser({
      id: "admin-support-1",
      email: "admin-support@nichot.com",
      role: "admin",
    });
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: "admin",
      })
    );

    // 1. Refuse l'activation sans numéro valide
    const missingPhoneRes = await supportPatch(
      new Request("http://localhost/api/v1/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_support",
          whatsappEnabled: true,
          whatsappPhone: "",
        }),
      })
    );
    expect(missingPhoneRes.status).toBe(400);

    // 2. Refuse un numéro mal formé
    const badPhoneRes = await supportPatch(
      new Request("http://localhost/api/v1/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_support",
          whatsappEnabled: true,
          whatsappPhone: "0699123456",
        }),
      })
    );
    expect(badPhoneRes.status).toBe(400);

    // 3. Configure et active le numéro + textes personnalisés
    const saveRes = await supportPatch(
      new Request("http://localhost/api/v1/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_support",
          whatsappEnabled: true,
          whatsappPhone: "+237 6 99 12 34 56",
          supportTeamNameFr: "Assistance Nichot Pro",
          supportTeamNameEn: "Nichot Pro Care",
          responseTimeLabelFr: "Réponse en 10 min",
          responseTimeLabelEn: "Replies in 10 min",
          welcomeMessageFr: "Bonjour ! Une question sur ton CV ou visa ?",
          welcomeMessageEn: "Hello! Have a question about your resume or visa?",
        }),
      })
    );
    expect(saveRes.status).toBe(200);
    const saveJson = await saveRes.json();
    expect(saveJson.data.support.whatsappEnabled).toBe(true);
    expect(saveJson.data.support.whatsappPhone).toBe("+237699123456");
    expect(saveJson.data.support.supportTeamNameFr).toBe("Assistance Nichot Pro");
    expect(saveJson.data.support.updatedBy).toBe("admin-support@nichot.com");

    // 4. Vérifie la persistance via GET et repository
    const getRes = await supportGet();
    expect(getRes.status).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.data.support.whatsappPhone).toBe("+237699123456");

    const stored = await getSupportSettings({ bypassCache: true });
    expect(stored.whatsappEnabled).toBe(true);
    expect(stored.whatsappPhone).toBe("+237699123456");

    // 5. Réinitialise les textes tout en conservant le numéro
    const resetRes = await supportPatch(
      new Request("http://localhost/api/v1/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_defaults",
          keepPhone: true,
        }),
      })
    );
    expect(resetRes.status).toBe(200);
    const resetJson = await resetRes.json();
    expect(resetJson.data.support.whatsappPhone).toBe("+237699123456");
    expect(resetJson.data.support.whatsappEnabled).toBe(true);
    expect(resetJson.data.support.supportTeamNameFr).toBe("Support Nichot");
  });
});
