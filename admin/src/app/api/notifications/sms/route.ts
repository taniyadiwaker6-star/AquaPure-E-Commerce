import { NextRequest, NextResponse } from 'next/server';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

/**
 * Server-side SMS Notification Dispatch (Fast2SMS or Twilio).
 * Never exposes provider API keys to client code and never fabricates delivery.
 */
export async function POST(req: NextRequest) {
  try {
    const { phone, message } = await req.json();
    if (!phone || !message) {
      return NextResponse.json(
        { sent: false, error: 'phone and message are required' },
        { status: 400 }
      );
    }

    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
    const fast2smsKey = process.env.FAST2SMS_API_KEY;
    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = process.env.TWILIO_FROM_NUMBER;

    if (fast2smsKey) {
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2smsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'q',
          message: String(message).slice(0, 160),
          numbers: cleanPhone,
        }),
      });
      const data = await res.json();
      return NextResponse.json({
        sent: res.ok && data?.return === true,
        provider: 'fast2sms',
        result: data,
      });
    }

    if (twilioSid && twilioToken && twilioFrom) {
      const creds = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const params = new URLSearchParams({
        To: String(phone).startsWith('+') ? String(phone) : `+91${cleanPhone}`,
        From: twilioFrom,
        Body: String(message).slice(0, 320),
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${creds}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        }
      );
      const data = await res.json();
      return NextResponse.json({
        sent: res.ok,
        provider: 'twilio',
        sid: data?.sid,
      });
    }

    return NextResponse.json({
      sent: false,
      configured: false,
      reason: 'SMS credentials (FAST2SMS_API_KEY or TWILIO_*) not configured on server',
    });
  } catch (error) {
    return NextResponse.json(
      { sent: false, error: error instanceof Error ? error.message : 'SMS error' },
      { status: 500 }
    );
  }
}
