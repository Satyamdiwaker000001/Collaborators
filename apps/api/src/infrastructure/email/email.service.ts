import { logger } from '../../config/logger.js';

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export interface SendEmailResult {
  sent: boolean;
  id?: string;
  reason?: 'not_configured' | 'send_failed';
  error?: string;
}

const RESEND_API_URL = 'https://api.resend.com/emails';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background:#f3f3ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111111;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:24px;border:1px solid #e8e8e4;overflow:hidden;">
          <tr>
            <td style="background:#111111;padding:24px 28px;color:#ffffff;">
              <div style="font-size:16px;font-weight:600;letter-spacing:-0.02em;">Collaborators</div>
              <div style="font-size:11px;color:#a1a1aa;margin-top:2px;">Software Development Cell · RBCET</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;letter-spacing:-0.02em;color:#111111;">${safeTitle}</h1>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#fbfbf9;border-top:1px solid #e8e8e4;font-size:11px;color:#6b6b66;">
              This is an automated message from Collaborators (SDC · RBCET).
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Zero-dependency Resend HTTPS email service.
 * Gracefully logs and skips when RESEND_API_KEY is not configured.
 */
export class EmailService {
  public isConfigured(): boolean {
    return Boolean(process.env.RESEND_API_KEY?.trim());
  }

  private getFromAddress(): string {
    return process.env.EMAIL_FROM?.trim() || 'Collaborators <onboarding@resend.dev>';
  }

  private getAppUrl(): string {
    return (process.env.APP_PUBLIC_URL?.trim() || 'http://localhost:5173').replace(/\/+$/, '');
  }

  public async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      logger.warn({ to: input.to, subject: input.subject }, 'Email skipped: RESEND_API_KEY is not configured');
      return { sent: false, reason: 'not_configured' };
    }

    try {
      const res = await fetch(RESEND_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.getFromAddress(),
          to: Array.isArray(input.to) ? input.to : [input.to],
          subject: input.subject,
          html: input.html,
          ...(input.text ? { text: input.text } : {}),
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        logger.error({ status: res.status, body: errText.slice(0, 300), to: input.to }, 'Resend API rejected email');
        return { sent: false, reason: 'send_failed', error: `HTTP ${res.status}: ${errText.slice(0, 200)}` };
      }

      const data = (await res.json()) as { id?: string };
      return { sent: true, ...(data.id ? { id: data.id } : {}) };
    } catch (err: any) {
      logger.error({ err: err?.message || err, to: input.to }, 'Resend email request failed');
      return { sent: false, reason: 'send_failed', error: err?.message || 'Network error' };
    }
  }

  public async sendMemberWelcomeEmail(params: {
    to: string;
    name: string;
    role: string;
    temporaryPassword?: string;
  }): Promise<SendEmailResult> {
    const safeName = escapeHtml(params.name);
    const safeRole = escapeHtml(params.role);
    const loginUrl = `${this.getAppUrl()}/login`;
    const passwordBlock = params.temporaryPassword
      ? `<div style="margin:18px 0;padding:14px 16px;border-radius:12px;background:#f3f3ef;border:1px solid #e8e8e4;">
           <div style="font-size:11px;color:#6b6b66;margin-bottom:4px;">Temporary password</div>
           <div style="font-family:monospace;font-size:15px;font-weight:600;color:#111111;">${escapeHtml(params.temporaryPassword)}</div>
         </div>
         <p style="margin:0 0 18px;font-size:13px;color:#52524e;line-height:1.6;">Please sign in and change your password from Settings immediately.</p>`
      : `<p style="margin:0 0 18px;font-size:13px;color:#52524e;line-height:1.6;">Use your registered email to sign in once your credentials are activated by the administrator.</p>`;

    const html = wrapEmailLayout(
      'Welcome to Collaborators',
      `<p style="margin:0 0 12px;font-size:14px;color:#111111;line-height:1.6;">Hi ${safeName},</p>
       <p style="margin:0 0 14px;font-size:13px;color:#52524e;line-height:1.6;">
         Your account has been created as <strong>${safeRole}</strong> in the Software Development Cell workspace.
       </p>
       ${passwordBlock}
       <a href="${loginUrl}" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;font-weight:500;">
         Open Collaborators
       </a>`,
    );

    return this.sendEmail({
      to: params.to,
      subject: 'Welcome to Collaborators (SDC · RBCET)',
      html,
    });
  }

  public async sendPasswordResetEmail(params: {
    to: string;
    name: string;
    temporaryPassword: string;
  }): Promise<SendEmailResult> {
    const safeName = escapeHtml(params.name);
    const loginUrl = `${this.getAppUrl()}/login`;
    const html = wrapEmailLayout(
      'Your password was reset',
      `<p style="margin:0 0 12px;font-size:14px;color:#111111;line-height:1.6;">Hi ${safeName},</p>
       <p style="margin:0 0 14px;font-size:13px;color:#52524e;line-height:1.6;">
         An administrator reset your Collaborators password and signed out your previous sessions.
       </p>
       <div style="margin:18px 0;padding:14px 16px;border-radius:12px;background:#f3f3ef;border:1px solid #e8e8e4;">
         <div style="font-size:11px;color:#6b6b66;margin-bottom:4px;">Temporary password</div>
         <div style="font-family:monospace;font-size:15px;font-weight:600;color:#111111;">${escapeHtml(params.temporaryPassword)}</div>
       </div>
       <p style="margin:0 0 18px;font-size:13px;color:#52524e;line-height:1.6;">Sign in and update this password in Settings right away.</p>
       <a href="${loginUrl}" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;font-weight:500;">
         Sign in now
       </a>`,
    );

    return this.sendEmail({
      to: params.to,
      subject: 'Password reset — Collaborators',
      html,
    });
  }

  public async sendExamPasskeyEmail(params: {
    to: string;
    name: string;
    assessmentTitle: string;
    passkey: string;
    examUrl?: string;
  }): Promise<SendEmailResult> {
    const safeName = escapeHtml(params.name);
    const safeTitle = escapeHtml(params.assessmentTitle);
    const portalUrl = params.examUrl || `${this.getAppUrl()}/exam-portal`;
    const html = wrapEmailLayout(
      'Your Exam Portal Passkey',
      `<p style="margin:0 0 12px;font-size:14px;color:#111111;line-height:1.6;">Hi ${safeName},</p>
       <p style="margin:0 0 14px;font-size:13px;color:#52524e;line-height:1.6;">
         You have been shortlisted for <strong>${safeTitle}</strong>. Use the passkey below to enter the Exam Portal during the scheduled window.
       </p>
       <div style="margin:18px 0;padding:14px 16px;border-radius:12px;background:#ecfdf5;border:1px solid #bbf7d0;">
         <div style="font-size:11px;color:#0f5132;margin-bottom:4px;">Access Passkey</div>
         <div style="font-family:monospace;font-size:18px;font-weight:700;letter-spacing:0.08em;color:#0f5132;">${escapeHtml(params.passkey)}</div>
       </div>
       <a href="${portalUrl}" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;font-weight:500;">
         Open Exam Portal
       </a>`,
    );

    return this.sendEmail({
      to: params.to,
      subject: `Exam Passkey: ${params.assessmentTitle}`,
      html,
    });
  }
}

export const defaultEmailService = new EmailService();
