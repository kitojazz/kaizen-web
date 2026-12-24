import "server-only";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendAuthEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from =
    (process.env.AUTH_FROM_EMAIL || process.env.LEAD_NOTIFY_FROM || "").trim();

  if (!apiKey || !from) {
    return { sent: false, reason: "missing-config" };
  }

  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#0c1422"><pre style="white-space:pre-wrap;font-family:Arial,sans-serif;margin:0">${escapeHtml(input.text)}</pre></div>`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html,
      }),
    });
    if (!response.ok) {
      console.warn("[auth-mail] Resend rechazó el envío:", response.status);
      return { sent: false, reason: `http-${response.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.warn("[auth-mail] error al enviar:", error);
    return { sent: false, reason: "network-error" };
  }
}
