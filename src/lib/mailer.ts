import nodemailer from "nodemailer";

export type EmailDeliveryMode = "gmail-smtp" | "dev-preview" | "unconfigured";

export interface EmailServiceStatus {
  configured: boolean;
  mode: EmailDeliveryMode;
  provider: "gmail-smtp";
}

export interface SendOtpEmailResult {
  sent: boolean;
  mode: EmailDeliveryMode;
  devPreviewOtp?: string;
  error?: string;
}

export function normalizeGmailAppPassword(raw: string | undefined): string {
  return (raw || "").replace(/\s+/g, "").trim();
}

export function isGmailConfigured(): boolean {
  const user = process.env.GMAIL_USER?.trim();
  const appPassword = normalizeGmailAppPassword(process.env.GMAIL_APP_PASSWORD);
  return Boolean(user && appPassword);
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
  const user = process.env.GMAIL_USER?.trim() || "";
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

export async function sendAccountOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  expiresInMinutes?: number;
}): Promise<SendOtpEmailResult> {
  if (isGmailConfigured()) {
    const gmailUser = process.env.GMAIL_USER!.trim();
    const from = process.env.MAIL_FROM?.trim() || `Nichot <${gmailUser}>`;
    const replyTo = process.env.MAIL_REPLY_TO?.trim() || gmailUser;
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
      console.error("[Nichot Mailer] Échec d'envoi SMTP Gmail :", message);
      return {
        sent: false,
        mode: "gmail-smtp",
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
    error: "GMAIL_USER ou GMAIL_APP_PASSWORD non configuré.",
  };
}
