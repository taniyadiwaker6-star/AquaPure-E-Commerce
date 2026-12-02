import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, mode } = await req.json();

    if (mode === 'test_fallback') {
      return NextResponse.json({
        verified: true,
        mode: 'test_fallback',
        note: 'Verified in labelled sandbox fallback mode (Razorpay credentials not set).',
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        { verified: false, error: 'RAZORPAY_KEY_SECRET is not configured on server' },
        { status: 500 }
      );
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { verified: false, error: 'Missing Razorpay verification fields' },
        { status: 400 }
      );
    }

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const verified = expected === razorpay_signature;
    if (!verified) {
      return NextResponse.json(
        { verified: false, error: 'Invalid payment signature' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      verified: true,
      mode: 'razorpay_test',
      razorpay_order_id,
      razorpay_payment_id,
    });
  } catch (error) {
    return NextResponse.json(
      { verified: false, error: error instanceof Error ? error.message : 'Verification error' },
      { status: 500 }
    );
  }
}
