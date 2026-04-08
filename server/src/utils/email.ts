import nodemailer from "nodemailer";
import { config } from "../config";
import { logger } from "../config/logger";

const transporter = nodemailer.createTransport({
  host: config.smtp.host,
  port: config.smtp.port,
  secure: false,
  auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
});

export async function sendInviteEmail(to: string, name: string, tempPassword: string, role: string, position: string): Promise<void> {
  try {
    await transporter.sendMail({
      from: config.smtp.from,
      to,
      subject: "You've been invited to TraceX",
      html: `
        <h2>Welcome to TraceX, ${name}!</h2>
        <p>You've been invited as a <strong>${role}</strong> (${position}).</p>
        <p><strong>Your credentials:</strong></p>
        <ul>
          <li>Email: ${to}</li>
          <li>Temporary Password: <code>${tempPassword}</code></li>
        </ul>
        <p><a href="${config.clientUrl}/login">Login here</a></p>
        <p>You'll be asked to set a new password on your first login.</p>
        <p>— TraceX Team</p>
      `,
    });
    logger.info(`Invite email sent to ${to}`);
  } catch (error) {
    logger.error(`Failed to send invite email to ${to}`, error);
  }
}

export async function sendNotificationEmail(to: string, name: string, subject: string, body: string, bugUrl?: string): Promise<void> {
  try {
    await transporter.sendMail({
      from: config.smtp.from,
      to,
      subject: `TraceX — ${subject}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
          <div style="border-bottom: 2px solid #1E5185; padding-bottom: 12px; margin-bottom: 20px;">
            <strong style="color: #1E5185; font-size: 16px;">TraceX</strong>
          </div>
          <p style="color: #161A1F; font-size: 14px; margin-bottom: 4px;">Hi ${name},</p>
          <p style="color: #5C6370; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">${body}</p>
          ${bugUrl ? `<a href="${bugUrl}" style="display: inline-block; padding: 8px 16px; background: #1E5185; color: white; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">View Bug</a>` : ""}
          <p style="color: #8B909A; font-size: 11px; margin-top: 24px; border-top: 1px solid #DADDE2; padding-top: 12px;">
            You're receiving this because of your notification settings in TraceX.
            <a href="${config.clientUrl}/settings" style="color: #1E5185;">Manage preferences</a>
          </p>
        </div>
      `,
    });
    logger.info(`Notification email sent to ${to}: ${subject}`);
  } catch (error) {
    logger.error(`Failed to send notification email to ${to}`, error);
  }
}

export async function sendPasswordResetEmail(to: string, name: string, resetToken: string): Promise<void> {
  try {
    const resetUrl = `${config.clientUrl}/reset-password?token=${resetToken}`;
    await transporter.sendMail({
      from: config.smtp.from,
      to,
      subject: "TraceX — Reset Your Password",
      html: `
        <h2>Password Reset</h2>
        <p>Hi ${name}, you requested a password reset.</p>
        <p><a href="${resetUrl}">Click here to reset your password</a></p>
        <p>This link expires in 10 minutes.</p>
        <p>If you didn't request this, ignore this email.</p>
      `,
    });
    logger.info(`Password reset email sent to ${to}`);
  } catch (error) {
    logger.error(`Failed to send reset email to ${to}`, error);
  }
}
