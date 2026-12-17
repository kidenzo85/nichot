// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieStore, mockNotFound } = vi.hoisted(() => ({
  cookieStore: new Map<string, string>(),
  mockNotFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: mockNotFound,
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

vi.mock("@/lib/anti-spam", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/anti-spam")>("@/lib/anti-spam");
  return {
    ...actual,
    verifyEmailDomainHasMx: vi.fn(async () => ({ valid: true, mxHosts: ["mx.gmail.com"] })),
  };
});

vi.mock("@/lib/mailer", () => ({
  getEmailServiceStatus: vi.fn(() => ({
    configured: true,
    mode: "smtp",
    provider: "gmail",
  })),
  sendAccountOtpEmail: vi.fn(async () => ({
    sent: true,
    mode: "smtp",
  })),
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import {
  createUser,
  getUserByEmail,
  updateUserRole,
} from "@/db/repository";
import {
  ADMIN_GATE_COOKIE_NAME,
  INITIAL_SUPER_ADMIN_EMAIL,
  SESSION_COOKIE_NAME,
  hashPassword,
  signAdminGateToken,
  signSessionToken,
  verifyAdminGateToken,
  verifySessionToken,
} from "@/lib/auth";
import { POST as loginPost } from "@/app/api/v1/auth/login/route";
import { POST as gatePost } from "@/app/api/v1/admin/gate/route";
import { GET as adminSyncGet } from "@/app/api/v1/admin/sync/route";
import { GET as usersGet, PATCH as usersPatch } from "@/app/api/v1/admin/users/route";
import { AdminView } from "@/components/views/admin-view";

async function seedVerifiedUser(params: {
  id: string;
  email: string;
  fullName: string;
  password: string;
  role: "user" | "admin" | "super_admin";
}) {
  const nowIso = new Date().toISOString();
  const passwordHash = await hashPassword(params.password);
  return createUser({
    id: params.id,
    email: params.email.toLowerCase(),
    passwordHash,
    fullName: params.fullName,
    role: params.role,
    originCountry: "cameroun",
    targetCountry: "canada",
    profession: "Ingénieur",
    experienceYears: 4,
    languages: ["Français", "Anglais"],
    cvCredits: 3,
    hasAllAccessPass: params.role !== "user",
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

describe("Accès Admin dissimulé & Gouvernance Super Admin", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    cookieStore.clear();
    mockNotFound.mockClear();
  });

  it("bloque /admin (404) sans cookie de porte ni session admin, et ouvre l'authentification après le gate", async () => {
    await expect(AdminView({ locale: "fr" })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalledTimes(1);

    const gateRes = await gatePost();
    expect(gateRes.status).toBe(200);
    const gateToken = cookieStore.get(ADMIN_GATE_COOKIE_NAME);
    expect(gateToken).toBeDefined();
    expect(await verifyAdminGateToken(gateToken!)).toBe(true);

    const unauthView = await AdminView({ locale: "fr" });
    expect(unauthView).toBeTruthy();
    expect(mockNotFound).toHaveBeenCalledTimes(1);
  });

  it("attribue automatiquement le rôle super_admin à fabricewilliam73@gmail.com lors de la connexion", async () => {
    await seedVerifiedUser({
      id: "user-fabrice-1",
      email: INITIAL_SUPER_ADMIN_EMAIL,
      fullName: "Fabrice William",
      password: "SuperPassword2026!",
      role: "user",
    });

    cookieStore.set(ADMIN_GATE_COOKIE_NAME, await signAdminGateToken());

    const res = await loginPost(
      new Request("http://localhost/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: INITIAL_SUPER_ADMIN_EMAIL,
          password: "SuperPassword2026!",
        }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.role).toBe("super_admin");

    const sessionToken = cookieStore.get(SESSION_COOKIE_NAME);
    expect(sessionToken).toBeDefined();
    const decoded = await verifySessionToken(sessionToken!);
    expect(decoded?.role).toBe("super_admin");
    expect(cookieStore.get(ADMIN_GATE_COOKIE_NAME)).toBeUndefined();

    const dbUser = await getUserByEmail(INITIAL_SUPER_ADMIN_EMAIL);
    expect(dbUser?.role).toBe("super_admin");
  });

  it("permet au super_admin de nommer un admin, le rétrograder immédiatement et nommer un autre super_admin", async () => {
    const superAdmin = await seedVerifiedUser({
      id: "user-fabrice-super",
      email: INITIAL_SUPER_ADMIN_EMAIL,
      fullName: "Fabrice William",
      password: "SuperPassword2026!",
      role: "super_admin",
    });
    const candidate = await seedVerifiedUser({
      id: "user-member-1",
      email: "membre@exemple.com",
      fullName: "Nadine Tchoupo",
      password: "MemberPass2026!",
      role: "user",
    });

    // Un utilisateur simple ne peut pas accéder à /api/v1/admin/users
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: candidate.id,
        email: candidate.email,
        fullName: candidate.fullName,
        role: "user",
      })
    );
    const forbiddenUserRes = await usersGet();
    expect(forbiddenUserRes.status).toBe(403);

    // Le super_admin se connecte
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: superAdmin.id,
        email: superAdmin.email,
        fullName: superAdmin.fullName,
        role: "super_admin",
      })
    );

    // Impossible de rétrograder le dernier super_admin
    const lastSuperRes = await usersPatch(
      new Request("http://localhost/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: superAdmin.id, role: "admin" }),
      })
    );
    expect(lastSuperRes.status).toBe(400);

    // Promotion de candidate -> admin
    const promoteRes = await usersPatch(
      new Request("http://localhost/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: candidate.id, role: "admin" }),
      })
    );
    expect(promoteRes.status).toBe(200);
    const promoteJson = await promoteRes.json();
    expect(promoteJson.data.user.role).toBe("admin");

    // Un admin simple peut accéder à /api/v1/admin/sync mais PAS à /api/v1/admin/users
    const candidateAdminJwt = await signSessionToken({
      userId: candidate.id,
      email: candidate.email,
      fullName: candidate.fullName,
      role: "admin",
    });
    cookieStore.set(SESSION_COOKIE_NAME, candidateAdminJwt);
    expect((await adminSyncGet()).status).toBe(200);
    expect((await usersGet()).status).toBe(403);

    // Rétrogradation de candidate -> user par le super_admin
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: superAdmin.id,
        email: superAdmin.email,
        fullName: superAdmin.fullName,
        role: "super_admin",
      })
    );
    const demoteRes = await usersPatch(
      new Request("http://localhost/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: candidate.id, role: "user" }),
      })
    );
    expect(demoteRes.status).toBe(200);
    expect((await demoteRes.json()).data.user.role).toBe("user");

    // Effet immédiat même avec l'ancien JWT admin de candidate
    cookieStore.set(SESSION_COOKIE_NAME, candidateAdminJwt);
    expect((await adminSyncGet()).status).toBe(403);

    // Le super_admin peut définir un autre super_admin
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: superAdmin.id,
        email: superAdmin.email,
        fullName: superAdmin.fullName,
        role: "super_admin",
      })
    );
    const promoteSuperRes = await usersPatch(
      new Request("http://localhost/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: candidate.id, role: "super_admin" }),
      })
    );
    expect(promoteSuperRes.status).toBe(200);
    expect((await promoteSuperRes.json()).data.user.role).toBe("super_admin");

    // Vérifie qu'une rétrogradation manuelle via updateUserRole fonctionne
    const updated = await updateUserRole(candidate.id, "user");
    expect(updated?.role).toBe("user");
  });

  it("autorise directement l'accès à AdminView pour admin et super_admin sans cookie de porte (y compris après promotion)", async () => {
    const superAdmin = await seedVerifiedUser({
      id: "user-fabrice-direct",
      email: INITIAL_SUPER_ADMIN_EMAIL,
      fullName: "Fabrice William",
      password: "SuperPassword2026!",
      role: "super_admin",
    });
    const candidate = await seedVerifiedUser({
      id: "user-promoted-direct",
      email: "admin-promu@exemple.com",
      fullName: "Admin Promu",
      password: "AdminPass2026!",
      role: "user",
    });

    // Sans cookie de porte : un utilisateur standard obtient 404 sur /admin
    const candidateSessionJwt = await signSessionToken({
      userId: candidate.id,
      email: candidate.email,
      fullName: candidate.fullName,
      role: "user",
    });
    cookieStore.set(SESSION_COOKIE_NAME, candidateSessionJwt);
    await expect(AdminView({ locale: "fr" })).rejects.toThrow("NEXT_NOT_FOUND");

    // Le super_admin peut accéder à /admin et /en/admin directement sans cookie de porte
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: superAdmin.id,
        email: superAdmin.email,
        fullName: superAdmin.fullName,
        role: "super_admin",
      })
    );
    expect(cookieStore.get(ADMIN_GATE_COOKIE_NAME)).toBeUndefined();
    const superFrView = await AdminView({ locale: "fr" });
    expect(superFrView).toBeTruthy();
    const superEnView = await AdminView({ locale: "en" });
    expect(superEnView).toBeTruthy();

    // Promotion de candidate -> admin : accès direct autorisé immédiatement même avec son JWT existant
    await updateUserRole(candidate.id, "admin");
    cookieStore.set(SESSION_COOKIE_NAME, candidateSessionJwt);
    const adminFrView = await AdminView({ locale: "fr" });
    expect(adminFrView).toBeTruthy();
    expect(mockNotFound).toHaveBeenCalledTimes(1);
  });
});
