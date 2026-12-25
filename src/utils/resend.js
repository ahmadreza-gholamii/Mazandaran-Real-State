import "server-only";
import { Resend } from "resend";
import {
  buildPasswordChangedEmail,
  buildPasswordResetEmail,
  buildPasswordResetUrl,
  deliverEmail,
  getPasswordResetEmailConfig,
} from "@/utils/passwordResetEmail.mjs";

let resendClient;
let configuredApiKey;

function getResendClient(config) {
  if (!resendClient || configuredApiKey !== config.apiKey) {
    resendClient = new Resend(config.apiKey);
    configuredApiKey = config.apiKey;
  }
  return resendClient;
}

async function sendEmail({ to, subject, html, text }) {
  const config = getPasswordResetEmailConfig();
  const resend = getResendClient(config);
  return deliverEmail((message) => resend.emails.send(message), {
    from: config.from,
    to,
    subject,
    html,
    text,
  });
}

export async function sendPasswordResetEmail({ email, name, token, language }) {
  const config = getPasswordResetEmailConfig();
  const resetUrl = buildPasswordResetUrl(config.siteUrl, token);
  const message = buildPasswordResetEmail({ name, resetUrl, language });
  return sendEmail({ to: email, ...message });
}

export async function sendPasswordChangedEmail({ email, name, language }) {
  const message = buildPasswordChangedEmail({ name, language });
  return sendEmail({ to: email, ...message });
}
