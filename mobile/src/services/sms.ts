import { Platform } from 'react-native';

function resolveAdminApiUrl(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_ADMIN_API_URL;
  if (!raw || raw.includes('your-aquapure-admin')) return undefined;
  if (Platform.OS === 'web' && raw.includes('10.0.2.2')) {
    return raw.replace('10.0.2.2', '127.0.0.1');
  }
  return raw;
}

export async function sendOrderSms(
  phone: string,
  message: string
): Promise<{ sent: boolean; reason?: string }> {
  const adminApiUrl = resolveAdminApiUrl();
  if (!adminApiUrl || !phone.trim()) {
    return { sent: false, reason: 'Admin API URL or phone unavailable' };
  }
  try {
    const res = await fetch(`${adminApiUrl}/api/notifications/sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message }),
    });
    return await res.json();
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'SMS request failed',
    };
  }
}
