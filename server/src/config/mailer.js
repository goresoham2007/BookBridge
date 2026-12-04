import nodemailer from 'nodemailer';
import { env, primaryClientUrl } from './env.js';
import { logger } from './logger.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const client = getTransporter();
  if (!client) {
    logger.info({ to, subject, text }, 'SMTP not configured; email logged locally');
    return { queued: false, devPreview: true };
  }

  const info = await client.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  logger.info({ messageId: info.messageId, to, subject }, 'Email sent');
  return { queued: true, messageId: info.messageId };
}

export async function sendVerificationEmail({ to, fullName, token }) {
  const verifyUrl = `${primaryClientUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: 'Verify your BookBridge email',
    text: `Hi ${fullName},\n\nWelcome to BookBridge! Verify your email by visiting:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: `
      <div style="font-family: Nunito, Arial, sans-serif; background:#F3E9DC; padding:24px; color:#2D2926;">
        <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border-radius:22px; padding:28px;">
          <h2 style="margin:0 0 12px;">Welcome to BookBridge, ${fullName}!</h2>
          <p style="line-height:1.6;">Please verify your email address to start donating and requesting books.</p>
          <p style="margin:24px 0;">
            <a href="${verifyUrl}" style="background:#EE5D6C; color:#FFFFFF; text-decoration:none; padding:12px 24px; border-radius:999px; font-weight:700; display:inline-block;">
              Verify Email
            </a>
          </p>
          <p style="font-size:13px; color:#7A716A;">This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>
        </div>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail({ to, fullName, token }) {
  const resetUrl = `${primaryClientUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: 'Reset your BookBridge password',
    text: `Hi ${fullName},\n\nReset your BookBridge password by visiting:\n${resetUrl}\n\nThis link expires in 1 hour.`,
    html: `
      <div style="font-family: Nunito, Arial, sans-serif; background:#F3E9DC; padding:24px; color:#2D2926;">
        <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border-radius:22px; padding:28px;">
          <h2 style="margin:0 0 12px;">Password Reset Request</h2>
          <p style="line-height:1.6;">Hi ${fullName}, click below to choose a new password for your BookBridge account.</p>
          <p style="margin:24px 0;">
            <a href="${resetUrl}" style="background:#877CE0; color:#FFFFFF; text-decoration:none; padding:12px 24px; border-radius:999px; font-weight:700; display:inline-block;">
              Reset Password
            </a>
          </p>
          <p style="font-size:13px; color:#7A716A;">This link expires in 1 hour. If you didn't request a reset, you can safely ignore this message.</p>
        </div>
      </div>
    `,
  });
}

export async function sendBookEventEmail({ to, subject, heading, body, ctaLabel, ctaPath }) {
  const link = `${primaryClientUrl}${ctaPath || '/requests'}`;
  return sendEmail({
    to,
    subject,
    text: `${heading}\n\n${body}\n\nOpen BookBridge: ${link}`,
    html: `
      <div style="font-family: Nunito, Arial, sans-serif; background:#F3E9DC; padding:24px; color:#2D2926;">
        <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border-radius:22px; padding:28px;">
          <h2 style="margin:0 0 12px;">${heading}</h2>
          <p style="line-height:1.6;">${body}</p>
          <p style="margin:24px 0;">
            <a href="${link}" style="background:#EE5D6C; color:#FFFFFF; text-decoration:none; padding:12px 24px; border-radius:999px; font-weight:700; display:inline-block;">
              ${ctaLabel || 'View Details'}
            </a>
          </p>
        </div>
      </div>
    `,
  });
}
