/**
 * EmailJS REST API helper for Order & Service Booking Confirmations.
 * Never fabricates success when EmailJS keys are absent.
 */
export interface EmailConfirmationPayload {
  to_email: string;
  to_name: string;
  subject: string;
  reference_id: string;
  summary: string;
  amount?: string;
}

export async function sendConfirmationEmail(
  payload: EmailConfirmationPayload
): Promise<{ sent: boolean; reason?: string }> {
  const serviceId = process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY;

  if (
    !serviceId ||
    !templateId ||
    !publicKey ||
    serviceId.includes('xxxx')
  ) {
    return {
      sent: false,
      reason: 'EmailJS credentials not configured in .env',
    };
  }

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          ...payload,
          reply_to: payload.to_email,
          message: `${payload.summary}${payload.amount ? ` | Amount: ${payload.amount}` : ''}`,
        },
      }),
    });
    if (!res.ok) {
      return { sent: false, reason: await res.text() };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Email request failed',
    };
  }
}
