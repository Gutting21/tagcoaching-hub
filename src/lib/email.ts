import "server-only";

export async function sendPasswordResetEmail(to: string, name: string, resetUrl: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || "TAG Performance & Nutrition <onboarding@resend.dev>";

  if (!apiKey) {
    // No email provider configured yet: log the link so it's still usable in dev/testing.
    console.warn(
      `[email] RESEND_API_KEY is not set. Password reset link for ${to}: ${resetUrl}`
    );
    return;
  }

  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);

  const { error } = await resend.emails.send({
    from,
    to,
    subject: "Reset your TAG Performance & Nutrition password",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color:#0284c7;">Reset your password</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset the password on your TAG Performance &amp; Nutrition account. Click the button below to choose a new one. This link expires in 1 hour.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background:#0284c7;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">
            Reset Password
          </a>
        </p>
        <p style="color:#64748b;font-size:13px;">If you didn't request this, you can safely ignore this email — your password won't change.</p>
      </div>
    `,
  });

  if (error) {
    console.error("[email] Failed to send password reset email:", error);
    throw new Error("Could not send reset email.");
  }
}
