import "server-only";

type LeadNotification = {
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  message: string;
  createdAt: string;
};

function asBool(value: string | undefined) {
  return value === "1" || value?.toLowerCase() === "true";
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function notifyNewLead(lead: LeadNotification) {
  if (!asBool(process.env.LEAD_NOTIFICATIONS_ENABLED)) {
    return { sent: false, skipped: true as const, reason: "disabled" };
  }

  const to = (process.env.LEAD_NOTIFY_TO || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const from = (process.env.LEAD_NOTIFY_FROM || "").trim();
  const subject =
    (process.env.LEAD_NOTIFY_SUBJECT || "Nueva consulta desde kaizen.com.uy").trim();
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();

  if (!resendApiKey || to.length === 0 || !from) {
    console.warn("[lead-notify] Notificación omitida: faltan RESEND_API_KEY, LEAD_NOTIFY_TO o LEAD_NOTIFY_FROM.");
    return { sent: false, skipped: true as const, reason: "missing-config" };
  }

  const text = [
    "Nueva consulta recibida en kaizen.com.uy",
    "",
    `Nombre: ${lead.name}`,
    `Correo electrónico: ${lead.email}`,
    `Teléfono: ${lead.phone}`,
    `Tema de consulta: ${lead.service || "No informado"}`,
    `Empresa: ${lead.company || "No informada"}`,
    `Fecha de recepción: ${lead.createdAt}`,
    "",
    "Mensaje:",
    lead.message,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#0c1422">
      <h2 style="margin:0 0 16px">Nueva consulta recibida en kaizen.com.uy</h2>
      <p><strong>Nombre:</strong> ${escapeHtml(lead.name)}</p>
      <p><strong>Correo electrónico:</strong> ${escapeHtml(lead.email)}</p>
      <p><strong>Teléfono:</strong> ${escapeHtml(lead.phone)}</p>
      <p><strong>Tema de consulta:</strong> ${escapeHtml(lead.service || "No informado")}</p>
      <p><strong>Empresa:</strong> ${escapeHtml(lead.company || "No informada")}</p>
      <p><strong>Fecha de recepción:</strong> ${escapeHtml(lead.createdAt)}</p>
      <p><strong>Mensaje:</strong></p>
      <pre style="white-space:pre-wrap;font-family:Arial,sans-serif;margin:0">${escapeHtml(lead.message)}</pre>
    </div>
  `.trim();

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, text, html, reply_to: lead.email }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend error ${response.status}${detail ? `: ${detail.slice(0,300)}` : ""}`);
  }

  return { sent: true as const };
}
