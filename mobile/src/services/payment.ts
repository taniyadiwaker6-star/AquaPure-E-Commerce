import { Platform } from 'react-native';

/**
 * Razorpay Test Mode & Labelled Test Fallback helper.
 */
export interface CreateRazorpayOrderResult {
  mode: 'razorpay_test' | 'test_fallback';
  configured: boolean;
  keyId?: string;
  orderId: string;
  amount: number;
  currency: string;
}

function resolveAdminApiUrl(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_ADMIN_API_URL;
  if (!raw || raw.includes('your-aquapure-admin')) return undefined;
  if (Platform.OS === 'web' && raw.includes('10.0.2.2')) {
    return raw.replace('10.0.2.2', '127.0.0.1');
  }
  return raw;
}

export async function createRazorpayTestOrder(
  amountInRupees: number,
  receipt: string
): Promise<CreateRazorpayOrderResult> {
  const adminApiUrl = resolveAdminApiUrl();
  const publicKey = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID;
  const amountInPaise = Math.round(amountInRupees * 100);

  if (adminApiUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(`${adminApiUrl}/api/razorpay/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountInPaise, receipt }),
        signal: controller.signal,
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fall through to local key check
    } finally {
      clearTimeout(timer);
    }
  }

  if (publicKey && publicKey.startsWith('rzp_test_') && !publicKey.includes('xxxx')) {
    return {
      mode: 'razorpay_test',
      configured: true,
      keyId: publicKey,
      orderId: `order_client_${Date.now()}`,
      amount: amountInPaise,
      currency: 'INR',
    };
  }

  return {
    mode: 'test_fallback',
    configured: false,
    orderId: `order_sandbox_${Date.now()}`,
    amount: amountInPaise,
    currency: 'INR',
  };
}

export async function verifyRazorpayPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature?: string;
  mode: 'razorpay_test' | 'test_fallback';
}): Promise<{ verified: boolean; note?: string }> {
  if (payload.mode === 'test_fallback') {
    return {
      verified: true,
      note: 'Sandbox test mode verification (configure RAZORPAY_KEY_ID & SECRET for live HMAC check).',
    };
  }

  const adminApiUrl = resolveAdminApiUrl();
  if (adminApiUrl) {
    try {
      const res = await fetch(`${adminApiUrl}/api/razorpay/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch {
      // Fallback if server unreachable during local offline testing
    }
  }
  return { verified: Boolean(payload.razorpay_payment_id) };
}

export function buildRazorpayCheckoutHtml(opts: {
  keyId: string;
  orderId: string;
  amountInPaise: number;
  name: string;
  email: string;
  phone: string;
}): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #0A2540; color: white; }
    .btn { background: #00B4D8; color: #0A2540; border: none; padding: 14px 24px; border-radius: 12px; font-weight: 800; font-size: 16px; cursor: pointer; }
  </style>
</head>
<body>
  <h3>AquaPure Secure Checkout</h3>
  <p>Opening Razorpay Test Mode...</p>
  <button class="btn" onclick="openPay()">Pay Now</button>
  <script>
    function postBack(payload) {
      var str = JSON.stringify(payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(str);
      } else if (window.parent) {
        window.parent.postMessage(str, '*');
      }
    }
    function openPay() {
      var options = {
        key: "${opts.keyId}",
        amount: "${opts.amountInPaise}",
        currency: "INR",
        name: "AquaPure Purifiers",
        description: "Water Purifier & Parts Order (Test Mode)",
        order_id: "${opts.orderId.startsWith('order_client_') ? '' : opts.orderId}",
        prefill: {
          name: ${JSON.stringify(opts.name)},
          email: ${JSON.stringify(opts.email)},
          contact: ${JSON.stringify(opts.phone)}
        },
        theme: { color: "#00B4D8" },
        handler: function (response) {
          postBack({ type: "success", data: response });
        },
        modal: {
          ondismiss: function () {
            postBack({ type: "dismissed" });
          }
        }
      };
      var rzp = new Razorpay(options);
      rzp.on('payment.failed', function (response) {
        postBack({ type: "failed", error: response.error });
      });
      rzp.open();
    }
    window.onload = function() { setTimeout(openPay, 350); };
  </script>
</body>
</html>`;
}
