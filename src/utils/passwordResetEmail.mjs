export function getPasswordResetEmailConfig(env = process.env) {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  const siteUrl = env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!apiKey) throw new Error("RESEND_API_KEY is not configured.");
  if (
    !from ||
    !/^[^<>\s]+@[^<>\s]+\.[^<>\s]+$/.test(from.match(/<([^<>]+)>/)?.[1] || from)
  ) {
    throw new Error("EMAIL_FROM must be a valid verified sender address.");
  }
  if (!siteUrl) throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");

  let parsedUrl;
  try {
    parsedUrl = new URL(siteUrl);
  } catch (error) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an absolute URL.", {
      cause: error,
    });
  }
  if (
    !["http:", "https:"].includes(parsedUrl.protocol) ||
    parsedUrl.username ||
    parsedUrl.password ||
    (parsedUrl.protocol !== "https:" &&
      !["localhost", "127.0.0.1"].includes(parsedUrl.hostname))
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS in production.");
  }

  return { apiKey, from, siteUrl: parsedUrl.origin };
}

export function buildPasswordResetUrl(siteUrl, token) {
  const url = new URL("/reset-password", siteUrl);
  url.searchParams.set("token", token);
  return url.toString();
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

export function buildPasswordResetEmail({ name, resetUrl, language = "en" }) {
  const isPersian = language === "fa";
  const greetingName = name?.trim()
    ? escapeHtml(name.trim())
    : isPersian
      ? "کاربر گرامی"
      : "there";
  const title = isPersian ? "بازنشانی گذرواژه" : "Reset your password";
  const greeting = isPersian
    ? `سلام ${greetingName}،`
    : `Hello ${greetingName},`;
  const description = isPersian
    ? "برای انتخاب گذرواژه جدید روی دکمه زیر بزنید. این پیوند تا ۱۵ دقیقه معتبر است."
    : "Use the button below to choose a new password. This link expires in 15 minutes.";
  const button = isPersian ? "انتخاب گذرواژه جدید" : "Reset password";
  const securityNotice = isPersian
    ? "اگر این درخواست را شما ثبت نکرده‌اید، این ایمیل را نادیده بگیرید؛ گذرواژه شما تغییر نخواهد کرد."
    : "If you did not request this, you can ignore this email. Your password will not change.";
  const safeUrl = escapeHtml(resetUrl);
  const direction = isPersian ? "rtl" : "ltr";

  return {
    subject: isPersian
      ? "بازنشانی گذرواژه خانه‌یار"
      : "Reset your KhanehYar password",
    html: `<!doctype html>
<html lang="${isPersian ? "fa" : "en"}" dir="${direction}">
  <body style="margin:0;background:#f5f6f7;font-family:Arial,sans-serif;color:#202124;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f5f6f7;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;">
          <tr><td style="padding:32px;">
            <p style="margin:0 0 24px;color:#202124;font-size:20px;font-weight:bold;">خانه‌یار · KhanehYar</p>
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.4;">${title}</h1>
            <p style="font-size:16px;line-height:1.7;">${greeting}</p>
            <p style="font-size:16px;line-height:1.7;">${description}</p>
            <p style="margin:28px 0;text-align:center;">
              <a href="${safeUrl}" style="display:inline-block;padding:14px 24px;border-radius:10px;background:#202124;color:#fff;text-decoration:none;font-weight:bold;">${button}</a>
            </p>
            <p style="font-size:13px;line-height:1.7;color:#5f6368;">${isPersian ? "اگر دکمه کار نکرد، این نشانی را در مرورگر باز کنید:" : "If the button does not work, open this link in your browser:"}<br><a href="${safeUrl}" style="color:#3157a4;word-break:break-all;">${safeUrl}</a></p>
            <p style="margin-top:24px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:13px;line-height:1.7;color:#5f6368;">${securityNotice}</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
    text: `${greeting}\n\n${description}\n\n${button}: ${resetUrl}\n\n${securityNotice}`,
  };
}

export function buildPasswordChangedEmail({ name, language = "en" }) {
  const isPersian = language === "fa";
  const greetingName = name?.trim()
    ? escapeHtml(name.trim())
    : isPersian
      ? "کاربر گرامی"
      : "there";
  const greeting = isPersian
    ? `سلام ${greetingName}،`
    : `Hello ${greetingName},`;
  const message = isPersian
    ? "گذرواژه حساب خانه‌یار شما تغییر کرد. اگر این تغییر را شما انجام نداده‌اید، فوراً با پشتیبانی تماس بگیرید."
    : "Your KhanehYar account password was changed. If you did not make this change, contact support immediately.";
  return {
    subject: isPersian
      ? "گذرواژه خانه‌یار تغییر کرد"
      : "Your KhanehYar password was changed",
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:32px auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;color:#202124;"><p style="font-weight:bold;">خانه‌یار · KhanehYar</p><p>${greeting}</p><p style="line-height:1.7;">${message}</p></div>`,
    text: `${greeting}\n\n${message}`,
  };
}

export async function deliverEmail(send, message) {
  const result = await send(message);
  if (result?.error)
    throw new Error("The email provider rejected the message.");
  return result?.data;
}
