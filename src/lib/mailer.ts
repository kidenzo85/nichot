import nodemailer from "nodemailer";

export type EmailDeliveryMode = "gmail-smtp" | "dev-preview" | "unconfigured";

export interface EmailServiceStatus {
  configured: boolean;
  mode: EmailDeliveryMode;
  provider: "gmail-smtp";
}

export type EmailErrorCode =
  | "EMAIL_UNCONFIGURED"
  | "SMTP_AUTH_FAILED"
  | "SMTP_DELIVERY_FAILED";

export interface SendOtpEmailResult {
  sent: boolean;
  mode: EmailDeliveryMode;
  devPreviewOtp?: string;
  error?: string;
  errorCode?: EmailErrorCode;
}

function stripWrappingQuotes(raw: string | undefined): string {
  const trimmed = (raw || "").trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizeGmailUser(raw: string | undefined): string {
  return stripWrappingQuotes(raw).replace(/^mailto:/i, "").trim();
}

export function normalizeGmailAppPassword(raw: string | undefined): string {
  return stripWrappingQuotes(raw).replace(/[\s\r\n]+/g, "").trim();
}

function isPlaceholderGmailConfig(user: string, appPassword: string): boolean {
  const lowerUser = user.toLowerCase();
  const lowerPass = appPassword.toLowerCase();
  return (
    lowerUser === "votre.adresse@gmail.com" ||
    lowerUser.endsWith("@example.com") ||
    /^x{8,}$/.test(lowerPass)
  );
}

export function isSmtpAuthError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code || "")
      : "";
  const responseCode =
    typeof error === "object" && error !== null && "responseCode" in error
      ? Number((error as { responseCode?: unknown }).responseCode)
      : 0;

  return (
    code === "EAUTH" ||
    responseCode === 535 ||
    responseCode === 534 ||
    /535[\s-]5\.7\.8|534[\s-]5\.7\.|Invalid login|BadCredentials|Username and Password not accepted|Application-specific password required/i.test(
      message
    )
  );
}

export function isGmailConfigured(): boolean {
  const user = normalizeGmailUser(process.env.GMAIL_USER);
  const appPassword = normalizeGmailAppPassword(process.env.GMAIL_APP_PASSWORD);
  if (!user || !appPassword) return false;
  return !isPlaceholderGmailConfig(user, appPassword);
}

export function getEmailServiceStatus(): EmailServiceStatus {
  if (isGmailConfigured()) {
    return {
      configured: true,
      mode: "gmail-smtp",
      provider: "gmail-smtp",
    };
  }
  if (process.env.NODE_ENV !== "production" || Boolean(process.env.VITEST)) {
    return {
      configured: false,
      mode: "dev-preview",
      provider: "gmail-smtp",
    };
  }
  return {
    configured: false,
    mode: "unconfigured",
    provider: "gmail-smtp",
  };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildOtpEmailContent(params: {
  fullName: string;
  otpCode: string;
  expiresInMinutes?: number;
}): { subject: string; text: string; html: string } {
  const expiresInMinutes = params.expiresInMinutes ?? 10;
  const safeName = escapeHtml(params.fullName);
  const safeCode = escapeHtml(params.otpCode);

  const subject = "Code de confirmation Nichot";

  const text = [
    `Bonjour ${params.fullName},`,
    "",
    "Voici votre code de confirmation à 6 chiffres pour valider votre adresse e-mail sur Nichot :",
    "",
    params.otpCode,
    "",
    `Ce code reste valide pendant ${expiresInMinutes} minutes.`,
    "Ne partagez jamais ce code avec un tiers.",
    "",
    "Si vous n'avez pas demandé la création de ce compte, vous pouvez ignorer ce message.",
    "",
    "Nichot",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:28px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background-color:#0F2A4A;padding:20px 24px;color:#FFFFFF;">
                <p style="margin:0;font-size:18px;font-weight:700;">Nichot</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
                  Bonjour ${safeName},
                </p>
                <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#334155;">
                  Saisissez ce code de confirmation à 6 chiffres sur la page d&apos;inscription pour valider votre adresse e-mail :
                </p>
                <div style="margin:0 0 18px;padding:16px 20px;background-color:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;text-align:center;">
                  <span style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#0F2A4A;">
                    ${safeCode}
                  </span>
                </div>
                <p style="margin:0 0 10px;font-size:13px;line-height:1.5;color:#475569;">
                  Ce code reste valide pendant ${expiresInMinutes} minutes.
                </p>
                <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#475569;">
                  Ne partagez jamais ce code avec un tiers.
                </p>
                <hr style="border:none;border-top:1px solid #E2E8F0;margin:16px 0;" />
                <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;">
                  Si vous n&apos;avez pas demandé la création de ce compte, vous pouvez ignorer ce message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export function createGmailTransporter() {
  const user = normalizeGmailUser(process.env.GMAIL_USER);
  const pass = normalizeGmailAppPassword(process.env.GMAIL_APP_PASSWORD);

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user,
      pass,
    },
  });
}

export async function verifyEmailTransport(): Promise<{
  ok: boolean;
  mode: EmailDeliveryMode;
  errorCode?: EmailErrorCode;
  error?: string;
}> {
  if (!isGmailConfigured()) {
    const status = getEmailServiceStatus();
    return {
      ok: status.mode === "dev-preview",
      mode: status.mode,
      ...(status.mode === "unconfigured"
        ? {
            errorCode: "EMAIL_UNCONFIGURED" as const,
            error: "GMAIL_USER ou GMAIL_APP_PASSWORD non configuré.",
          }
        : {}),
    };
  }

  try {
    const transporter = createGmailTransporter();
    if (typeof transporter.verify === "function") {
      await transporter.verify();
    }
    return { ok: true, mode: "gmail-smtp" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur SMTP inconnue.";
    const authFailed = isSmtpAuthError(error);
    return {
      ok: false,
      mode: "gmail-smtp",
      errorCode: authFailed ? "SMTP_AUTH_FAILED" : "SMTP_DELIVERY_FAILED",
      error: authFailed
        ? "Identifiants SMTP Gmail refusés (535/EAUTH). Vérifiez GMAIL_USER et le mot de passe d'application Google (16 caractères)."
        : message,
    };
  }
}

export async function sendAccountOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  expiresInMinutes?: number;
}): Promise<SendOtpEmailResult> {
  if (isGmailConfigured()) {
    const gmailUser = normalizeGmailUser(process.env.GMAIL_USER);
    const from = stripWrappingQuotes(process.env.MAIL_FROM) || `Nichot <${gmailUser}>`;
    const replyTo = normalizeGmailUser(process.env.MAIL_REPLY_TO) || gmailUser;
    const { subject, text, html } = buildOtpEmailContent({
      fullName: params.fullName,
      otpCode: params.otpCode,
      expiresInMinutes: params.expiresInMinutes ?? 10,
    });

    try {
      const transporter = createGmailTransporter();
      await transporter.sendMail({
        from,
        replyTo,
        to: params.to,
        subject,
        text,
        html,
        headers: {
          "Auto-Submitted": "auto-generated",
          "X-Auto-Response-Suppress": "OOF, AutoReply",
        },
      });

      return {
        sent: true,
        mode: "gmail-smtp",
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erreur SMTP inconnue.";
      const authFailed = isSmtpAuthError(error);
      console.error("[Nichot Mailer] Échec d'envoi SMTP Gmail :", message);
      return {
        sent: false,
        mode: "gmail-smtp",
        errorCode: authFailed ? "SMTP_AUTH_FAILED" : "SMTP_DELIVERY_FAILED",
        error: message,
      };
    }
  }

  if (process.env.NODE_ENV !== "production" || Boolean(process.env.VITEST)) {
    if (!process.env.VITEST) {
      console.info(
        `[Nichot Mailer - Aperçu local] Code OTP pour ${params.to} : ${params.otpCode}`
      );
    }
    return {
      sent: true,
      mode: "dev-preview",
      devPreviewOtp: params.otpCode,
    };
  }

  return {
    sent: false,
    mode: "unconfigured",
    errorCode: "EMAIL_UNCONFIGURED",
    error: "GMAIL_USER ou GMAIL_APP_PASSWORD non configuré.",
  };
}

export interface SendJobApplicationEmailParams {
  recipientEmail: string;
  jobTitle: string;
  company: string;
  city: string;
  applyUrl: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  message: string;
  cvSummaryText?: string;
  cvAttachmentFilename?: string;
  locale?: "fr" | "en";
}

export interface SendJobApplicationEmailResult {
  sent: boolean;
  confirmationSent: boolean;
  mode: EmailDeliveryMode;
  error?: string;
}

function sanitizeHeaderDisplayName(raw: string): string {
  return raw.replace(/[\r\n"<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function buildJobApplicationEmailContent(params: SendJobApplicationEmailParams): {
  recruiterSubject: string;
  recruiterText: string;
  recruiterHtml: string;
  candidateSubject: string;
  candidateText: string;
  candidateHtml: string;
} {
  const isEn = params.locale === "en";
  const safeCandidateName = escapeHtml(params.candidateName);
  const safeCandidateEmail = escapeHtml(params.candidateEmail);
  const safeCandidatePhone = escapeHtml(params.candidatePhone || (isEn ? "Not provided" : "Non renseigné"));
  const safeJobTitle = escapeHtml(params.jobTitle);
  const safeCompany = escapeHtml(params.company);
  const safeCity = escapeHtml(params.city);
  const safeRecipient = escapeHtml(params.recipientEmail);
  const safeMessageHtml = escapeHtml(params.message).replace(/\n/g, "<br />");
  const safeCvHtml = params.cvSummaryText?.trim()
    ? escapeHtml(params.cvSummaryText.trim()).replace(/\n/g, "<br />")
    : "";

  const recruiterSubject = isEn
    ? `Application: ${params.jobTitle} - ${params.candidateName}`
    : `Candidature : ${params.jobTitle} - ${params.candidateName}`;

  const recruiterText = [
    isEn ? `Hello ${params.company} Hiring Team,` : `Bonjour l'équipe recrutement de ${params.company},`,
    "",
    isEn
      ? `A candidate has submitted an application via Nichot for the role: ${params.jobTitle} (${params.city}).`
      : `Un(e) candidat(e) vient de soumettre sa candidature via Nichot pour le poste : ${params.jobTitle} (${params.city}).`,
    "",
    isEn ? "--- CANDIDATE DETAILS ---" : "--- COORDONNÉES DU CANDIDAT ---",
    `${isEn ? "Full name" : "Nom complet"} : ${params.candidateName}`,
    `${isEn ? "Direct reply email" : "E-mail de réponse directe"} : ${params.candidateEmail}`,
    `${isEn ? "Phone / WhatsApp" : "Téléphone / WhatsApp"} : ${params.candidatePhone || (isEn ? "Not provided" : "Non renseigné")}`,
    "",
    isEn
      ? `IMPORTANT: To reply directly to the candidate, simply reply to this email (${params.candidateEmail}).`
      : `IMPORTANT : Pour répondre directement au candidat, répondez simplement à cet e-mail (${params.candidateEmail}).`,
    "",
    isEn ? "--- MESSAGE ---" : "--- MESSAGE DE CANDIDATURE ---",
    params.message,
    ...(params.cvSummaryText?.trim()
      ? [
          "",
          isEn ? "--- ATTACHED PROFILE / RESUME SUMMARY ---" : "--- RÉSUMÉ DU CV JOINT ---",
          params.cvSummaryText.trim(),
        ]
      : []),
  ].join("\n");

  const recruiterHtml = `<!DOCTYPE html>
<html lang="${isEn ? "en" : "fr"}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(recruiterSubject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:24px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background-color:#0F2A4A;padding:20px 24px;color:#FFFFFF;">
                <p style="margin:0;font-size:18px;font-weight:700;">Nichot · ${isEn ? "Direct Job Application" : "Candidature Directe"}</p>
                <p style="margin:4px 0 0;font-size:13px;color:#CBD5E1;">${safeJobTitle} (${safeCompany})</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">
                  ${isEn ? `Hello ${safeCompany} Hiring Team,` : `Bonjour l&apos;équipe recrutement de ${safeCompany},`}
                </p>
                <div style="margin:0 0 18px;padding:14px 16px;background-color:#F0FDFA;border:1px solid #99F6E4;border-radius:10px;">
                  <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#0F766E;">
                    ${isEn ? "Candidate contact (direct Reply-To enabled)" : "Coordonnées du candidat (réponse directe activée)"}
                  </p>
                  <p style="margin:0;font-size:14px;line-height:1.6;color:#1E293B;">
                    <strong>${isEn ? "Name" : "Nom"} :</strong> ${safeCandidateName}<br />
                    <strong>${isEn ? "Email" : "E-mail"} :</strong> <a href="mailto:${safeCandidateEmail}" style="color:#0F2A4A;">${safeCandidateEmail}</a><br />
                    <strong>${isEn ? "Phone" : "Téléphone"} :</strong> ${safeCandidatePhone}<br />
                    <strong>${isEn ? "Location" : "Lieu du poste"} :</strong> ${safeCity}
                  </p>
                </div>
                <p style="margin:0 0 8px;font-size:13px;font-weight:700;text-transform:uppercase;color:#64748B;">
                  ${isEn ? "Candidate message" : "Message du candidat"}
                </p>
                <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
                  ${safeMessageHtml}
                </p>
                ${
                  safeCvHtml
                    ? `<div style="margin:0 0 18px;padding:16px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
                        <p style="margin:0 0 8px;font-size:13px;font-weight:700;text-transform:uppercase;color:#0F2A4A;">
                          ${isEn ? "Resume summary" : "Résumé du CV"}
                        </p>
                        <p style="margin:0;font-size:13px;line-height:1.6;color:#334155;">${safeCvHtml}</p>
                      </div>`
                    : ""
                }
                <hr style="border:none;border-top:1px solid #E2E8F0;margin:16px 0;" />
                <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;">
                  ${isEn ? `Hit Reply to write directly to ${safeCandidateEmail}.` : `Cliquez sur Répondre pour écrire directement à ${safeCandidateEmail}.`}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const candidateSubject = isEn
    ? `Application sent: ${params.jobTitle} (${params.company})`
    : `Candidature envoyée : ${params.jobTitle} (${params.company})`;

  const candidateText = [
    isEn ? `Hello ${params.candidateName},` : `Bonjour ${params.candidateName},`,
    "",
    isEn
      ? `Your application for "${params.jobTitle}" at ${params.company} has been sent to ${params.recipientEmail}.`
      : `Votre candidature pour le poste « ${params.jobTitle} » chez ${params.company} a bien été transmise à ${params.recipientEmail}.`,
    "",
    isEn
      ? `Any reply from the recruiter will arrive directly at this email address (${params.candidateEmail}).`
      : `Les réponses du recruteur arriveront directement sur votre adresse e-mail (${params.candidateEmail}).`,
    "",
    isEn ? `Original job link: ${params.applyUrl}` : `Lien d'origine de l'offre : ${params.applyUrl}`,
    "",
    "Nichot",
  ].join("\n");

  const candidateHtml = `<!DOCTYPE html>
<html lang="${isEn ? "en" : "fr"}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(candidateSubject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:24px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background-color:#0F2A4A;padding:20px 24px;color:#FFFFFF;">
                <p style="margin:0;font-size:18px;font-weight:700;">Nichot</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">
                  ${isEn ? `Hello ${safeCandidateName},` : `Bonjour ${safeCandidateName},`}
                </p>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">
                  ${
                    isEn
                      ? `Your application for <strong>${safeJobTitle}</strong> at <strong>${safeCompany}</strong> has been transmitted to <strong>${safeRecipient}</strong>.`
                      : `Votre candidature pour le poste <strong>${safeJobTitle}</strong> chez <strong>${safeCompany}</strong> a bien été envoyée à <strong>${safeRecipient}</strong>.`
                  }
                </p>
                <div style="margin:0 0 16px;padding:14px 16px;background-color:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;">
                  <p style="margin:0;font-size:14px;line-height:1.6;color:#065F46;">
                    ${
                      isEn
                        ? `Recruiter replies will be delivered directly to your inbox: <strong>${safeCandidateEmail}</strong>.`
                        : `Les réponses du recruteur arriveront directement dans votre boîte e-mail : <strong>${safeCandidateEmail}</strong>.`
                    }
                  </p>
                </div>
                <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;">
                  Nichot
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    recruiterSubject,
    recruiterText,
    recruiterHtml,
    candidateSubject,
    candidateText,
    candidateHtml,
  };
}

export async function sendJobApplicationEmails(
  params: SendJobApplicationEmailParams
): Promise<SendJobApplicationEmailResult> {
  if (isGmailConfigured()) {
    const gmailUser = normalizeGmailUser(process.env.GMAIL_USER);
    const from =
      stripWrappingQuotes(process.env.MAIL_FROM) || `Nichot Candidatures <${gmailUser}>`;
    const safeDisplayName = sanitizeHeaderDisplayName(params.candidateName);
    const candidateReplyTo = safeDisplayName
      ? `"${safeDisplayName}" <${params.candidateEmail}>`
      : params.candidateEmail;
    const content = buildJobApplicationEmailContent(params);

    try {
      const transporter = createGmailTransporter();
      const attachments =
        params.cvSummaryText?.trim() && params.cvAttachmentFilename
          ? [
              {
                filename: params.cvAttachmentFilename,
                content: params.cvSummaryText.trim(),
                contentType: "text/plain; charset=utf-8",
              },
            ]
          : undefined;

      await transporter.sendMail({
        from,
        replyTo: candidateReplyTo,
        to: params.recipientEmail,
        subject: content.recruiterSubject,
        text: content.recruiterText,
        html: content.recruiterHtml,
        headers: {
          "X-Candidate-Email": params.candidateEmail,
        },
        ...(attachments ? { attachments } : {}),
      });

      let confirmationSent = false;
      try {
        await transporter.sendMail({
          from: stripWrappingQuotes(process.env.MAIL_FROM) || `Nichot <${gmailUser}>`,
          replyTo: params.recipientEmail,
          to: params.candidateEmail,
          subject: content.candidateSubject,
          text: content.candidateText,
          html: content.candidateHtml,
        });
        confirmationSent = true;
      } catch (confirmErr) {
        console.warn(
          "[Nichot Mailer] Accusé candidat non envoyé :",
          confirmErr instanceof Error ? confirmErr.message : "Erreur SMTP"
        );
      }

      return {
        sent: true,
        confirmationSent,
        mode: "gmail-smtp",
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erreur SMTP inconnue.";
      console.error("[Nichot Mailer] Échec d'envoi candidature SMTP :", message);
      return {
        sent: false,
        confirmationSent: false,
        mode: "gmail-smtp",
        error: message,
      };
    }
  }

  if (process.env.NODE_ENV !== "production" || Boolean(process.env.VITEST)) {
    if (!process.env.VITEST) {
      console.info(
        `[Nichot Mailer - Aperçu local] Candidature pour ${params.jobTitle} envoyée à ${params.recipientEmail} (Reply-To: ${params.candidateEmail})`
      );
    }
    return {
      sent: true,
      confirmationSent: true,
      mode: "dev-preview",
    };
  }

  return {
    sent: false,
    confirmationSent: false,
    mode: "unconfigured",
    error: "GMAIL_USER ou GMAIL_APP_PASSWORD non configuré.",
  };
}

export function buildGuestCvReceiptEmailContent(params: {
  candidateName: string;
  referenceCode: string;
  resumeTitle: string;
  recoveryUrl: string;
  pdfDownloadUrl: string;
  locale?: "fr" | "en";
}): { subject: string; text: string; html: string } {
  const isEn = params.locale === "en";
  const safeName = escapeHtml(params.candidateName || (isEn ? "Candidate" : "Candidat"));
  const safeRef = escapeHtml(params.referenceCode);
  const safeTitle = escapeHtml(params.resumeTitle);
  const safeRecovery = escapeHtml(params.recoveryUrl);
  const safePdf = escapeHtml(params.pdfDownloadUrl);

  const subject = isEn
    ? `Your Nichot resume receipt and PDF access (${params.referenceCode})`
    : `Reçu Nichot et accès direct à votre CV PDF (${params.referenceCode})`;

  const text = [
    isEn ? `Hello ${params.candidateName},` : `Bonjour ${params.candidateName},`,
    "",
    isEn
      ? `Your payment (${params.referenceCode}) for "${params.resumeTitle}" is confirmed.`
      : `Votre paiement (${params.referenceCode}) pour « ${params.resumeTitle} » est confirmé.`,
    "",
    isEn
      ? `Open your unlocked resume without creating an account: ${params.recoveryUrl}`
      : `Retrouver votre CV débloqué sans créer de compte : ${params.recoveryUrl}`,
    isEn
      ? `Download your PDF directly: ${params.pdfDownloadUrl}`
      : `Télécharger directement votre PDF : ${params.pdfDownloadUrl}`,
    "",
    isEn
      ? "Note: single-resume payments are locked to your identity to prevent unauthorized copying."
      : "Note : le paiement unitaire reste verrouillé sur votre identité pour protéger votre dossier.",
    "",
    "Nichot",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="${isEn ? "en" : "fr"}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:24px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background-color:#0F2A4A;padding:20px 24px;color:#FFFFFF;">
                <p style="margin:0;font-size:18px;font-weight:700;">Nichot · ${isEn ? "Resume Receipt" : "Reçu CV PDF"}</p>
                <p style="margin:4px 0 0;font-size:13px;color:#CBD5E1;">${safeRef}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">
                  ${isEn ? `Hello ${safeName},` : `Bonjour ${safeName},`}
                </p>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">
                  ${
                    isEn
                      ? `Your purchase for <strong>${safeTitle}</strong> is confirmed. You can open or re-download your clean PDF at any time using the private link below.`
                      : `Votre achat pour <strong>${safeTitle}</strong> est confirmé. Vous pouvez rouvrir ou re-télécharger votre PDF propre à tout moment via ce lien privé.`
                  }
                </p>
                <p style="margin:0 0 12px;">
                  <a href="${safePdf}" style="display:inline-block;background-color:#0D9488;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 18px;border-radius:10px;">
                    ${isEn ? "Download my PDF" : "Télécharger mon CV PDF"}
                  </a>
                </p>
                <p style="margin:0 0 16px;">
                  <a href="${safeRecovery}" style="color:#1D4ED8;font-weight:700;font-size:13px;">
                    ${isEn ? "Reopen my resume in Studio" : "Rouvrir mon CV dans le Studio"}
                  </a>
                </p>
                <hr style="border:none;border-top:1px solid #E2E8F0;margin:16px 0;" />
                <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;">
                  ${
                    isEn
                      ? "For added convenience, you can also sign in or create an account with this email address to sync all your resumes across devices."
                      : "Pour plus de praticité, vous pouvez aussi vous connecter ou créer un compte avec cet e-mail pour retrouver vos CV sur tous vos appareils."
                  }
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export async function sendGuestCvReceiptEmail(params: {
  to: string;
  candidateName: string;
  referenceCode: string;
  resumeTitle: string;
  recoveryUrl: string;
  pdfDownloadUrl: string;
  locale?: "fr" | "en";
}): Promise<{ sent: boolean; mode: EmailDeliveryMode; error?: string }> {
  if (isGmailConfigured()) {
    const gmailUser = normalizeGmailUser(process.env.GMAIL_USER);
    const from = stripWrappingQuotes(process.env.MAIL_FROM) || `Nichot <${gmailUser}>`;
    const replyTo = normalizeGmailUser(process.env.MAIL_REPLY_TO) || gmailUser;
    const content = buildGuestCvReceiptEmailContent(params);
    try {
      const transporter = createGmailTransporter();
      await transporter.sendMail({
        from,
        replyTo,
        to: params.to,
        subject: content.subject,
        text: content.text,
        html: content.html,
      });
      return { sent: true, mode: "gmail-smtp" };
    } catch (error) {
      return {
        sent: false,
        mode: "gmail-smtp",
        error: error instanceof Error ? error.message : "Erreur SMTP",
      };
    }
  }

  if (process.env.NODE_ENV !== "production" || Boolean(process.env.VITEST)) {
    return { sent: true, mode: "dev-preview" };
  }

  return { sent: false, mode: "unconfigured", error: "SMTP non configuré." };
}

