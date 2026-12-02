import { NextRequest, NextResponse } from 'next/server';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  try {
    const { token, title, body, data } = await req.json();

    if (!token || !title || !body) {
      return NextResponse.json(
        { sent: false, reason: 'Missing push token, title, or body' },
        { status: 200 }
      );
    }

    // Expo Push Token support (works seamlessly with Expo Android & FCM)
    if (String(token).startsWith('ExponentPushToken[')) {
      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: token,
          sound: 'default',
          title,
          body,
          data: data || {},
        }),
      });
      const result = await res.json();
      return NextResponse.json({ sent: res.ok, provider: 'expo_fcm', result });
    }

    return NextResponse.json({
      sent: false,
      reason: 'Token stored for Firestore real-time in-app delivery (non-Expo token).',
    });
  } catch (error) {
    return NextResponse.json(
      { sent: false, error: error instanceof Error ? error.message : 'Push dispatch error' },
      { status: 500 }
    );
  }
}
