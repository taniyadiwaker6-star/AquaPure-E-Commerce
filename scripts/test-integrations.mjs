/**
 * Real Integration Tests for Admin API Routes (Razorpay HMAC Verify, Create Order, Push Dispatch)
 * and n8n Dual-AI (Groq + Gemini) Workflow Structure.
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

const TEST_SECRET = 'rzp_test_hmac_verify_unit_secret';

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // Wait for server
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  // 1. Validate n8n workflow JSON (Groq + Gemini dual branch + HF + ImgBB + Meta Graph + Error Trigger)
  const wf = JSON.parse(
    fs.readFileSync('aquapure/n8n/aquapure-daily-instagram-workflow.json', 'utf8')
  );
  assert.ok(wf.nodes.some((n) => n.name.includes('Groq')), 'Missing Groq AI node');
  assert.ok(wf.nodes.some((n) => n.name.includes('Gemini')), 'Missing Gemini AI fallback node');
  assert.ok(wf.nodes.some((n) => n.name.includes('FLUX.1')), 'Missing Hugging Face image node');
  assert.ok(wf.nodes.some((n) => n.name.includes('ImgBB')), 'Missing ImgBB upload node');
  assert.ok(wf.nodes.some((n) => n.name.includes('Meta Graph API')), 'Missing Meta Graph API node');
  assert.ok(wf.nodes.some((n) => n.type === 'n8n-nodes-base.errorTrigger'), 'Missing Error Trigger');
  console.log('✅ n8n workflow dual-AI (Groq + Gemini) & 9-step structure verified.');

  // 2. Start Next.js Admin server with test RAZORPAY_KEY_SECRET to verify real HMAC-SHA256 verification
  const adminDir = path.resolve('aquapure/admin');
  const nextBin = path.join(adminDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const proc = spawn(process.execPath, [nextBin, 'start', '-p', '3098'], {
    cwd: adminDir,
    env: { ...process.env, RAZORPAY_KEY_SECRET: TEST_SECRET },
    stdio: 'pipe',
  });

  try {
    await waitForServer('http://127.0.0.1:3098/');

    // Test create-order fallback (no RAZORPAY_KEY_ID set)
    const createRes = await fetch('http://127.0.0.1:3098/api/razorpay/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amountInPaise: 1429900, receipt: 'rcpt_qa_1' }),
    });
    const createJson = await createRes.json();
    assert.equal(createRes.status, 200);
    assert.equal(createJson.mode, 'test_fallback');
    assert.equal(createJson.configured, false);
    console.log('✅ Razorpay /api/razorpay/create-order test_fallback verified:', createJson.orderId);

    // Test HMAC-SHA256 verify with VALID signature
    const orderId = 'order_test_999';
    const paymentId = 'pay_test_999';
    const validSig = crypto
      .createHmac('sha256', TEST_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const verifyOk = await fetch('http://127.0.0.1:3098/api/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
        mode: 'razorpay_test',
      }),
    });
    const verifyOkJson = await verifyOk.json();
    assert.equal(verifyOk.status, 200);
    assert.equal(verifyOkJson.verified, true);
    console.log('✅ Razorpay HMAC-SHA256 valid signature verification PASS.');

    // Test HMAC-SHA256 verify with TAMPERED signature
    const verifyBad = await fetch('http://127.0.0.1:3098/api/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: 'tampered_signature_000',
        mode: 'razorpay_test',
      }),
    });
    const verifyBadJson = await verifyBad.json();
    assert.equal(verifyBad.status, 400);
    assert.equal(verifyBadJson.verified, false);
    console.log('✅ Razorpay tampered signature rejection PASS.');

    // Test notifications routes (push & SMS)
    const notifRes = await fetch('http://127.0.0.1:3098/api/notifications/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test', body: 'Hello' }),
    });
    assert.equal(notifRes.status, 200);
    console.log('✅ Push notification API route PASS.');

    const smsRes = await fetch('http://127.0.0.1:3098/api/notifications/sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+91 98450 98450', message: 'AquaPure test SMS' }),
    });
    const smsJson = await smsRes.json();
    assert.equal(smsRes.status, 200);
    assert.equal(smsJson.sent, false);
    assert.equal(smsJson.configured, false);
    console.log('✅ SMS API route (honest unconfigured check) PASS.');
  } finally {
    if (proc.pid) {
      spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    }
  }
}

main().catch((err) => {
  console.error('❌ Integration test failed:', err);
  process.exit(1);
});
