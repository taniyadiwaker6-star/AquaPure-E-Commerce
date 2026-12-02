import { NextRequest, NextResponse } from 'next/server';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  try {
    const { amountInPaise, receipt, notes } = await req.json();

    if (!amountInPaise || typeof amountInPaise !== 'number' || amountInPaise <= 0) {
      return NextResponse.json({ error: 'Valid amountInPaise is required' }, { status: 400 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret || keyId.includes('xxxx')) {
      return NextResponse.json({
        mode: 'test_fallback',
        configured: false,
        orderId: `order_sandbox_${Date.now()}`,
        amount: amountInPaise,
        currency: 'INR',
        message:
          'Razorpay Test API credentials are not configured. Returning labelled sandbox test order.',
      });
    }

    const credentials = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(amountInPaise),
        currency: 'INR',
        receipt: receipt || `rcpt_${Date.now()}`,
        notes: notes || {},
      }),
    });

    const data = await rzpRes.json();
    if (!rzpRes.ok) {
      return NextResponse.json(
        { error: data?.error?.description || 'Razorpay order creation failed' },
        { status: rzpRes.status }
      );
    }

    return NextResponse.json({
      mode: 'razorpay_test',
      configured: true,
      keyId,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
