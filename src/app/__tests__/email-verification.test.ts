// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { cookieSetMock, cookieDeleteMock, sendMailMock, createTransportMock } = vi.hoisted(() => ({
  cookieSetMock: vi.fn(),
  cookieDeleteMock: vi.fn(),
  sendMailMock: vi.fn(),
  createTransportMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn(() => undefined),
    set: cookieSetMock,
    delete: cookieDeleteMock,
  })),
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: createTransportMock,
  },
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import { getUserByEmail, setUserVerificationToken } from "@/db/repository";
import {
  checkRateLimit,
  evaluateBotSignals,
  hasInvalidEmailHygiene,
  isDisposableEmail,
  isSpammyFullName,
  resetRateLimitsForTests,
} from "@/lib/anti-spam";
import {
  createOtpChallenge,
  evaluateResendQuota,
  getResendCooldownRemainingSeconds,
  hashVerificationOtp,
  OTP_MAX_ATTEMPTS,
  verifyOtpHash,
} from "@/lib/email-verification";
import { isGmailConfigured, sendAccountOtpEmail } from "@/lib/mailer";
import { POST as registerPost } from "@/app/api/v1/auth/register/route";
import { POST as loginPost } from "@/app/api/v1/auth/login/route";
import { POST as verifyEmailPost } from "@/app/api/v1/auth/verify-email/route";
import { POST as resendVerificationPost } from "@/app/api/v1/auth/resend-verification/route";

function extractOtpFromSentEmail(callIndex = 0): string {
  const mailArg = sendMailMock.mock.calls[callIndex]?.[0] as { text?: string } | undefined;
  const text = mailArg?.text || "";
  const match = text.match(/\b(\d{6})\b/);
  if (!match?.[1]) {
    throw new Error(`Code OTP 6 chiffres introuvable dans l'e-mail envoyé: ${text}`);
  }
  return match[1];
}

function makeJsonRequest(
  url: string,
  payload: Record<string, unknown>,
  ip = "198.51.100.10"
): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(payload),
  });
}

describe("Utilitaires OTP 6 chiffres & protections anti-spam", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    resetRateLimitsForTests();
    vi.unstubAllEnvs();
    cookieSetMock.mockClear();
    cookieDeleteMock.mockClear();
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ messageId: "msg-test-1" });
    createTransportMock.mockReset();
    createTransportMock.mockReturnValue({ sendMail: sendMailMock });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("génère des OTP 6 chiffres HMAC-hachés et vérifie en temps constant", () => {
    const now = 1_765_000_000_000;
    const challenge = createOtpChallenge("USER@Exemple.com", now);

    expect(challenge.otpCode).toMatch(/^\d{6}$/);
    expect(challenge.tokenHash).toBe(hashVerificationOtp("user@exemple.com", challenge.otpCode));
    expect(challenge.tokenHash).not.toContain(challenge.otpCode);
    expect(new Date(challenge.expiresAt).getTime() - now).toBe(10 * 60 * 1000);

    expect(verifyOtpHash("user@exemple.com", challenge.otpCode, challenge.tokenHash)).toBe(true);
    expect(
      verifyOtpHash("user@exemple.com", ` ${challenge.otpCode.slice(0, 3)}-${challenge.otpCode.slice(3)} `, challenge.tokenHash)
    ).toBe(true);
    expect(verifyOtpHash("autre@exemple.com", challenge.otpCode, challenge.tokenHash)).toBe(false);
    expect(verifyOtpHash("user@exemple.com", "000000", challenge.tokenHash)).toBe(
      challenge.otpCode === "000000"
    );
    expect(verifyOtpHash("user@exemple.com", "12ab", challenge.tokenHash)).toBe(false);
    expect(verifyOtpHash("user@exemple.com", challenge.otpCode, null)).toBe(false);

    expect(getResendCooldownRemainingSeconds(null, now)).toBe(0);
    expect(getResendCooldownRemainingSeconds(new Date(now - 10_000).toISOString(), now)).toBe(50);
    expect(getResendCooldownRemainingSeconds(new Date(now - 61_000).toISOString(), now)).toBe(0);

    expect(evaluateResendQuota(new Date(now - 10_000).toISOString(), 4, now)).toEqual({
      allowed: true,
      nextCount: 5,
      retryAfterSeconds: 0,
    });
    const capped = evaluateResendQuota(new Date(now - 10_000).toISOString(), 5, now);
    expect(capped.allowed).toBe(false);
    expect(capped.retryAfterSeconds).toBeGreaterThan(0);

    expect(evaluateResendQuota(new Date(now - 61 * 60_000).toISOString(), 5, now)).toEqual({
      allowed: true,
      nextCount: 1,
      retryAfterSeconds: 0,
    });
  });

  it("détecte les e-mails jetables, noms spam, bots honeypot/vitesse et limite par IP", () => {
    expect(isDisposableEmail("test@yopmail.com")).toBe(true);
    expect(isDisposableEmail("user@sub.yopmail.com")).toBe(true);
    expect(isDisposableEmail("bot@mailinator.com")).toBe(true);
    expect(isDisposableEmail("candidat@gmail.com")).toBe(false);

    vi.stubEnv("BLOCKED_EMAIL_DOMAINS", "spam-domain.tld, another.org");
    expect(isDisposableEmail("x@spam-domain.tld")).toBe(true);
    expect(isDisposableEmail("x@sub.another.org")).toBe(true);

    expect(hasInvalidEmailHygiene("bad\r\n@gmail.com")).toBe(true);
    expect(hasInvalidEmailHygiene("a..b@gmail.com")).toBe(true);
    expect(hasInvalidEmailHygiene("user@localhost")).toBe(true);
    expect(hasInvalidEmailHygiene("alice@gmail.com")).toBe(false);

    expect(isSpammyFullName("Promo https://evil.com")).toBe(true);
    expect(isSpammyFullName("Visit www.spam.ru")).toBe(true);
    expect(isSpammyFullName("Alice <script>")).toBe(true);
    expect(isSpammyFullName("Acheter casino.xyz")).toBe(true);
    expect(isSpammyFullName("Jean-François Mbarga")).toBe(false);

    const now = 1_765_000_000_000;
    expect(evaluateBotSignals({ honeypot: "http://spam.com", formStartedAt: now - 5000, nowMs: now })).toMatchObject({
      blocked: true,
      code: "SPAM_DETECTED",
    });
    expect(evaluateBotSignals({ honeypot: "", formStartedAt: now - 500, nowMs: now })).toMatchObject({
      blocked: true,
      code: "BOT_SPEED_DETECTED",
    });
    expect(evaluateBotSignals({ honeypot: "", formStartedAt: now - 3000, nowMs: now })).toEqual({
      blocked: false,
    });

    for (let i = 0; i < 3; i += 1) {
      expect(checkRateLimit("test-bucket", "1.2.3.4", 3, 60_000, now + i).allowed).toBe(true);
    }
    const blocked = checkRateLimit("test-bucket", "1.2.3.4", 3, 60_000, now + 10);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(checkRateLimit("test-bucket", "1.2.3.4", 3, 60_000, now + 65_000).allowed).toBe(true);
  });

  it("envoie un e-mail OTP Gmail SMTP sans aucun lien ni mot promotionnel avec en-têtes RFC", async () => {
    vi.stubEnv("GMAIL_USER", "contact@nichot-test.com");
    vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop");
    vi.stubEnv("MAIL_FROM", "Nichot <contact@nichot-test.com>");
    vi.stubEnv("MAIL_REPLY_TO", "support@nichot-test.com");

    const result = await sendAccountOtpEmail({
      to: "nouveau@exemple.com",
      fullName: 'Alice <script>alert("xss")</script>',
      otpCode: "482913",
      expiresInMinutes: 10,
    });

    expect(result).toEqual({ sent: true, mode: "gmail-smtp" });
    expect(createTransportMock).toHaveBeenCalledWith({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: "contact@nichot-test.com",
        pass: "abcdefghijklmnop",
      },
    });
    expect(sendMailMock).toHaveBeenCalledTimes(1);

    const mail = sendMailMock.mock.calls[0][0] as {
      from: string;
      replyTo: string;
      to: string;
      subject: string;
      text: string;
      html: string;
      headers: Record<string, string>;
    };

    expect(mail.to).toBe("nouveau@exemple.com");
    expect(mail.replyTo).toBe("support@nichot-test.com");
    expect(mail.subject).toBe("Code de confirmation Nichot");
    expect(mail.headers["Auto-Submitted"]).toBe("auto-generated");
    expect(mail.headers["X-Auto-Response-Suppress"]).toBe("OOF, AutoReply");

    expect(mail.text).toContain("482913");
    expect(mail.html).toContain("482913");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).not.toContain("<script>");

    // Aucun lien ni déclencheur promotionnel anti-spam
    const combinedLower = `${mail.subject}\n${mail.text}\n${mail.html}`.toLowerCase();
    expect(combinedLower).not.toContain("http://");
    expect(combinedLower).not.toContain("https://");
    expect(combinedLower).not.toContain("<a ");
    for (const spamWord of ["gratuit", "offert", "cadeau", "bonus", "urgent", "cliquez ici"]) {
      expect(combinedLower).not.toContain(spamWord);
    }
  });

  it("retourne devPreviewOtp en dev sans Gmail configuré et refuse en production", async () => {
    vi.stubEnv("GMAIL_USER", "");
    vi.stubEnv("GMAIL_APP_PASSWORD", "");

    const devResult = await sendAccountOtpEmail({
      to: "dev@exemple.com",
      fullName: "Dev User",
      otpCode: "123456",
    });
    expect(devResult).toEqual({
      sent: true,
      mode: "dev-preview",
      devPreviewOtp: "123456",
    });

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VITEST", "");

    const prodResult = await sendAccountOtpEmail({
      to: "prod@exemple.com",
      fullName: "Prod User",
      otpCode: "123456",
    });
    expect(prodResult.sent).toBe(false);
    expect(prodResult.mode).toBe("unconfigured");
  });
});

describe("Flux complet de confirmation OTP & anti-spam sur les routes Auth", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    resetRateLimitsForTests();
    vi.unstubAllEnvs();
    vi.stubEnv("GMAIL_USER", "noreply@nichot-test.com");
    vi.stubEnv("GMAIL_APP_PASSWORD", "qwer tyui opaz sxed");
    cookieSetMock.mockClear();
    cookieDeleteMock.mockClear();
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ messageId: "msg-smtp-1" });
    createTransportMock.mockReset();
    createTransportMock.mockReturnValue({ sendMail: sendMailMock });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejette e-mails jetables, honeypot, soumissions bots rapides, noms spam et floods IP sans envoyer d'e-mail", async () => {
    const validFormStartedAt = Date.now() - 5000;

    // 1. E-mail jetable
    const disposableRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Jean Test",
          email: "spammer@yopmail.com",
          password: "Password2026!",
          formStartedAt: validFormStartedAt,
        },
        "198.51.100.21"
      )
    );
    expect(disposableRes.status).toBe(400);
    expect((await disposableRes.json()).error.code).toBe("DISPOSABLE_EMAIL_NOT_ALLOWED");

    // 2. Honeypot rempli
    const honeypotRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Bot User",
          email: "bot@gmail.com",
          password: "Password2026!",
          website: "https://buy-backlinks.example",
          formStartedAt: validFormStartedAt,
        },
        "198.51.100.22"
      )
    );
    expect(honeypotRes.status).toBe(400);
    expect((await honeypotRes.json()).error.code).toBe("SPAM_DETECTED");

    // 3. Soumission trop rapide (< 2s)
    const fastRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Fast Bot",
          email: "fast@gmail.com",
          password: "Password2026!",
          formStartedAt: Date.now() - 200,
        },
        "198.51.100.23"
      )
    );
    expect(fastRes.status).toBe(429);
    expect((await fastRes.json()).error.code).toBe("BOT_SPEED_DETECTED");

    // 4. Nom spam avec URL
    const spamNameRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Promo http://spam.com",
          email: "alice@gmail.com",
          password: "Password2026!",
          formStartedAt: validFormStartedAt,
        },
        "198.51.100.24"
      )
    );
    expect(spamNameRes.status).toBe(400);
    expect((await spamNameRes.json()).error.code).toBe("SPAM_DETECTED");

    expect(sendMailMock).not.toHaveBeenCalled();

    // 5. Flood IP (> 5 inscriptions en 15 min depuis la même IP)
    for (let i = 0; i < 5; i += 1) {
      const okRes = await registerPost(
        makeJsonRequest(
          "http://localhost/api/v1/auth/register",
          {
            fullName: `Candidat ${i}`,
            email: `candidat${i}@gmail.com`,
            password: "Password2026!",
            formStartedAt: validFormStartedAt,
          },
          "198.51.100.99"
        )
      );
      expect(okRes.status).toBe(201);
    }

    const floodRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Candidat 6",
          email: "candidat6@gmail.com",
          password: "Password2026!",
          formStartedAt: validFormStartedAt,
        },
        "198.51.100.99"
      )
    );
    expect(floodRes.status).toBe(429);
    expect((await floodRes.json()).error.code).toBe("RATE_LIMITED");
  });

  it("gère le cycle OTP complet : inscription, tentatives limitées, validation et connexion", async () => {
    const regRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Clarisse Mbarga",
          email: "clarisse@gmail.com",
          password: "MonMotDePasse2026!",
          formStartedAt: Date.now() - 5000,
        },
        "198.51.100.30"
      )
    );
    expect(regRes.status).toBe(201);
    const regJson = await regRes.json();
    expect(regJson.success).toBe(true);
    expect(regJson.data.emailVerified).toBe(false);
    expect(regJson.data.requiresEmailVerification).toBe(true);
    expect(regJson.data.verificationMethod).toBe("otp");
    expect(regJson.data.expiresInMinutes).toBe(10);
    expect(cookieSetMock).not.toHaveBeenCalled();

    const otp1 = extractOtpFromSentEmail(0);
    const createdUser = await getUserByEmail("clarisse@gmail.com");
    expect(createdUser?.emailVerified).toBe(false);
    expect(createdUser?.verificationAttempts).toBe(0);
    expect(createdUser?.verificationResendCount).toBe(1);
    expect(createdUser?.verificationTokenHash).toBe(hashVerificationOtp("clarisse@gmail.com", otp1));

    // Connexion refusée avant validation
    const unverifiedLoginRes = await loginPost(
      makeJsonRequest("http://localhost/api/v1/auth/login", {
        email: "clarisse@gmail.com",
        password: "MonMotDePasse2026!",
      })
    );
    expect(unverifiedLoginRes.status).toBe(403);
    const unverifiedLoginJson = await unverifiedLoginRes.json();
    expect(unverifiedLoginJson.error.code).toBe("EMAIL_NOT_VERIFIED");
    expect(unverifiedLoginJson.error.details.verificationMethod).toBe("otp");
    expect(cookieSetMock).not.toHaveBeenCalled();

    // Format non 6 chiffres -> 400 INVALID_OTP_FORMAT
    const badFormatRes = await verifyEmailPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/verify-email",
        { email: "clarisse@gmail.com", code: "123" },
        "198.51.100.31"
      )
    );
    expect(badFormatRes.status).toBe(400);
    expect((await badFormatRes.json()).error.code).toBe("INVALID_OTP_FORMAT");

    // 5 tentatives erronées -> verrouillage et invalidation du code actif
    const wrongCode = otp1 === "999999" ? "888888" : "999999";
    for (let attempt = 1; attempt < OTP_MAX_ATTEMPTS; attempt += 1) {
      const failRes = await verifyEmailPost(
        makeJsonRequest(
          "http://localhost/api/v1/auth/verify-email",
          { email: "clarisse@gmail.com", code: wrongCode },
          "198.51.100.32"
        )
      );
      expect(failRes.status).toBe(400);
      const failJson = await failRes.json();
      expect(failJson.error.code).toBe("INVALID_OTP");
      expect(failJson.error.details.remainingAttempts).toBe(OTP_MAX_ATTEMPTS - attempt);
    }

    const lockoutRes = await verifyEmailPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/verify-email",
        { email: "clarisse@gmail.com", code: wrongCode },
        "198.51.100.33"
      )
    );
    expect(lockoutRes.status).toBe(429);
    expect((await lockoutRes.json()).error.code).toBe("OTP_MAX_ATTEMPTS");

    // Même le vrai otp1 ne passe plus après verrouillage
    const afterLockRes = await verifyEmailPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/verify-email",
        { email: "clarisse@gmail.com", code: otp1 },
        "198.51.100.34"
      )
    );
    expect(afterLockRes.status).toBe(400);
    expect((await afterLockRes.json()).error.code).toBe("OTP_INVALIDATED");

    // Simule > 60s écoulées et renvoie un nouveau code OTP
    const lockedUser = await getUserByEmail("clarisse@gmail.com");
    await setUserVerificationToken(lockedUser!.id, {
      tokenHash: lockedUser!.verificationTokenHash,
      expiresAt: lockedUser!.verificationTokenExpiresAt,
      sentAt: new Date(Date.now() - 120_000).toISOString(),
      attempts: lockedUser!.verificationAttempts,
      resendCount: lockedUser!.verificationResendCount,
    });

    const resendRes = await resendVerificationPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/resend-verification",
        { email: "clarisse@gmail.com" },
        "198.51.100.35"
      )
    );
    expect(resendRes.status).toBe(200);
    const otp2 = extractOtpFromSentEmail(1);

    // Validation avec otp2 -> active le compte et crée la session
    const verifyOkRes = await verifyEmailPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/verify-email",
        { email: "clarisse@gmail.com", code: otp2 },
        "198.51.100.36"
      )
    );
    expect(verifyOkRes.status).toBe(200);
    const verifyOkJson = await verifyOkRes.json();
    expect(verifyOkJson.success).toBe(true);
    expect(verifyOkJson.data.verified).toBe(true);
    expect(verifyOkJson.data.user.emailVerified).toBe(true);
    expect(cookieSetMock).toHaveBeenCalledTimes(1);

    // Re-vérifier un compte déjà vérifié -> 409 ALREADY_VERIFIED sans nouveau cookie
    const alreadyRes = await verifyEmailPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/verify-email",
        { email: "clarisse@gmail.com", code: otp2 },
        "198.51.100.37"
      )
    );
    expect(alreadyRes.status).toBe(409);
    expect((await alreadyRes.json()).error.code).toBe("ALREADY_VERIFIED");
    expect(cookieSetMock).toHaveBeenCalledTimes(1);

    // Connexion réussie
    const loginOkRes = await loginPost(
      makeJsonRequest("http://localhost/api/v1/auth/login", {
        email: "clarisse@gmail.com",
        password: "MonMotDePasse2026!",
      })
    );
    expect(loginOkRes.status).toBe(200);
    expect(cookieSetMock).toHaveBeenCalledTimes(2);
  });

  it("applique le cooldown 60s, le quota horaire, l'expiration OTP et le rollback SMTP", async () => {
    await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Paul Kouam",
          email: "paul@gmail.com",
          password: "Password2026!",
          formStartedAt: Date.now() - 5000,
        },
        "198.51.100.40"
      )
    );
    const firstOtp = extractOtpFromSentEmail(0);

    // Cooldown 60s
    const immediateResend = await resendVerificationPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/resend-verification",
        { email: "paul@gmail.com" },
        "198.51.100.41"
      )
    );
    expect(immediateResend.status).toBe(429);

    // Quota 5/heure dépassé
    const user = await getUserByEmail("paul@gmail.com");
    await setUserVerificationToken(user!.id, {
      tokenHash: user!.verificationTokenHash,
      expiresAt: user!.verificationTokenExpiresAt,
      sentAt: new Date(Date.now() - 120_000).toISOString(),
      attempts: 0,
      resendCount: 5,
    });
    const quotaRes = await resendVerificationPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/resend-verification",
        { email: "paul@gmail.com" },
        "198.51.100.42"
      )
    );
    expect(quotaRes.status).toBe(429);

    // Expiration > 10 min -> 410 OTP_EXPIRED
    await setUserVerificationToken(user!.id, {
      tokenHash: hashVerificationOtp("paul@gmail.com", firstOtp),
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
      sentAt: new Date(Date.now() - 120_000).toISOString(),
      attempts: 0,
      resendCount: 1,
    });
    const expiredRes = await verifyEmailPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/verify-email",
        { email: "paul@gmail.com", code: firstOtp },
        "198.51.100.43"
      )
    );
    expect(expiredRes.status).toBe(410);
    expect((await expiredRes.json()).error.code).toBe("OTP_EXPIRED");

    // E-mail inconnu sur resend -> 200 générique sans fuite ni envoi
    const unknownRes = await resendVerificationPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/resend-verification",
        { email: "inconnu@gmail.com" },
        "198.51.100.44"
      )
    );
    expect(unknownRes.status).toBe(200);
    expect(sendMailMock).toHaveBeenCalledTimes(1);

    // Rollback en cas d'échec SMTP
    sendMailMock.mockRejectedValueOnce(new Error("Invalid Gmail App Password"));
    const rollbackRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Marc Biya",
          email: "marc@gmail.com",
          password: "Password2026!",
          formStartedAt: Date.now() - 5000,
        },
        "198.51.100.45"
      )
    );
    expect(rollbackRes.status).toBe(503);
    expect((await rollbackRes.json()).error.code).toBe("EMAIL_DELIVERY_FAILED");
    expect(await getUserByEmail("marc@gmail.com")).toBeNull();

    // Compte démo pré-seedé reste connectable directement
    const demoLogin = await loginPost(
      makeJsonRequest("http://localhost/api/v1/auth/login", {
        email: "candidat@nichot.com",
        password: "NichotDemo2026!",
      })
    );
    expect(demoLogin.status).toBe(200);
  });

  it("normalise les variables Gmail entourées de guillemets, rejette les placeholders et accepte les e-mails avec espaces mobile", async () => {
    vi.stubEnv("GMAIL_USER", ' "votre.adresse@gmail.com" ');
    vi.stubEnv("GMAIL_APP_PASSWORD", '"xxxx xxxx xxxx xxxx"');
    expect(isGmailConfigured()).toBe(false);

    vi.stubEnv("GMAIL_USER", ' "contact@nichot-test.com" ');
    vi.stubEnv("GMAIL_APP_PASSWORD", ' "abcd efgh ijkl mnop" ');
    expect(isGmailConfigured()).toBe(true);

    // E-mail avec espaces autour (autocomplétion clavier mobile)
    const regTrimRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "  Brice Martial  ",
          email: "  brice.mobile@gmail.com  ",
          password: "Password2026!",
          formStartedAt: Date.now() - 5000,
        },
        "198.51.100.50"
      )
    );
    expect(regTrimRes.status).toBe(201);
    expect(createTransportMock).toHaveBeenCalledWith({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: "contact@nichot-test.com",
        pass: "abcdefghijklmnop",
      },
    });

    const otp = extractOtpFromSentEmail(0);
    const verifyTrimRes = await verifyEmailPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/verify-email",
        { email: " brice.mobile@gmail.com ", code: otp },
        "198.51.100.51"
      )
    );
    expect(verifyTrimRes.status).toBe(200);

    const loginTrimRes = await loginPost(
      makeJsonRequest("http://localhost/api/v1/auth/login", {
        email: " brice.mobile@gmail.com ",
        password: "Password2026!",
      })
    );
    expect(loginTrimRes.status).toBe(200);

    // Erreur SMTP 535 BadCredentials -> message clair sans accuser l'e-mail du visiteur
    const smtpAuthError = Object.assign(
      new Error("Invalid login: 535-5.7.8 Username and Password not accepted."),
      { code: "EAUTH", responseCode: 535 }
    );
    sendMailMock.mockRejectedValueOnce(smtpAuthError);
    const authFailRes = await registerPost(
      makeJsonRequest(
        "http://localhost/api/v1/auth/register",
        {
          fullName: "Autre Visiteur",
          email: "autre.visiteur@gmail.com",
          password: "Password2026!",
          formStartedAt: Date.now() - 5000,
        },
        "198.51.100.52"
      )
    );
    expect(authFailRes.status).toBe(503);
    const authFailJson = await authFailRes.json();
    expect(authFailJson.error.code).toBe("EMAIL_DELIVERY_FAILED");
    expect(authFailJson.error.message).toContain("authentification SMTP");
  });
});
