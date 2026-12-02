/**
 * Comprehensive Full-Stack Live QA Verification (Playwright + Chrome)
 * Exercises ALL customer, dealer, and admin workflows, responsive layouts,
 * images, empty/error states, modals, and real-time Firestore sync.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const ADMIN_URL = 'http://127.0.0.1:3000';
const MOBILE_URL = 'http://127.0.0.1:8081';

async function main() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });

  const adminErrors = [];
  const mobileErrors = [];

  try {
    // =========================================================================
    // 1. ADMIN DASHBOARD LOGIN & RESPONSIVE CHECKS
    // =========================================================================
    const adminCtx = await browser.newContext({ viewport: { width: 1366, height: 840 } });
    const adminPage = await adminCtx.newPage();
    adminPage.on('pageerror', (e) => adminErrors.push(`pageerror: ${e.message}`));
    adminPage.on('console', (msg) => {
      if (msg.type() === 'error') adminErrors.push(`console.error: ${msg.text()}`);
    });

    await adminPage.goto(ADMIN_URL, { waitUntil: 'domcontentloaded' });
    await adminPage.waitForSelector('#admin-email', { timeout: 20000 });
    await adminPage.fill('#admin-email', 'admin@aquapure.in');
    await adminPage.fill('#admin-pass', 'AquaAdmin!2026');
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForSelector('text=Live Firestore Sync', { timeout: 15000 });
    await adminPage.waitForSelector('text=Order Pipeline by Status', { timeout: 10000 });
    console.log('✅ QA ADMIN OVERVIEW PASS: KPIs, charts, and Live Firestore Sync verified.');

    // Responsive mobile drawer check on Admin
    await adminPage.setViewportSize({ width: 390, height: 844 });
    await adminPage.click('button[aria-label="Open navigation menu"]');
    await adminPage.waitForSelector('button[aria-label="Close navigation menu"]', { timeout: 5000 });
    await adminPage.click('button[aria-label="Close navigation menu"]');
    await adminPage.setViewportSize({ width: 1366, height: 840 });
    console.log('✅ QA ADMIN RESPONSIVE DRAWER PASS: Mobile <dialog> drawer opens/closes.');

    // Open Orders tab and leave live (no refresh!)
    await adminPage.click('button:has-text("Orders")');
    await adminPage.waitForSelector('[aria-label="Orders table"]', { timeout: 10000 });

    // =========================================================================
    // 2. MOBILE APP ONBOARDING, VALIDATION, REGISTER & CATALOG
    // =========================================================================
    const mobileCtx = await browser.newContext({ viewport: { width: 412, height: 892 } });
    const mobilePage = await mobileCtx.newPage();
    mobilePage.on('pageerror', (e) => mobileErrors.push(`pageerror: ${e.message}`));
    mobilePage.on('console', (msg) => {
      if (msg.type() === 'error') mobileErrors.push(`console.error: ${msg.text()}`);
    });

    await mobilePage.goto(MOBILE_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await mobilePage.waitForSelector('text=AquaPure', { timeout: 60000 });

    const skipBtn = mobilePage.locator('text=Skip').first();
    if (await skipBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await skipBtn.click();
    }

    // Auth validation error check
    await mobilePage.waitForSelector('text=Customer Sign In', { timeout: 15000 });
    await mobilePage.click('[data-testid="auth-submit-btn"]');
    await mobilePage.waitForSelector('text=Email and password are required.', { timeout: 5000 });

    // Register a new Customer
    await mobilePage.click('text=Register');
    const custEmail = `qa.user.${Date.now()}@aquapure.in`;
    await mobilePage.fill('input[placeholder="Full Name *"]', 'Priya Nair');
    await mobilePage.fill('input[placeholder="Mobile Number (+91...) *"]', '+91 98450 98450');
    await mobilePage.fill('input[placeholder="Email Address *"]', custEmail);
    await mobilePage.fill('input[placeholder="Password (min 6 chars) *"]', 'AquaPass!2026');
    await mobilePage.click('[data-testid="auth-submit-btn"]');

    await mobilePage.waitForSelector('text=Hello, Priya', { timeout: 15000 });
    await mobilePage.waitForSelector('text=56 items', { timeout: 10000 });

    // Verify rendered images on Home screen have loaded (naturalWidth > 0)
    await mobilePage.waitForTimeout(1000);
    const brokenImgCount = await mobilePage.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs.filter((img) => !img.complete || img.naturalWidth === 0).length;
    });
    assert.equal(brokenImgCount, 0, `Found ${brokenImgCount} broken images on Mobile Home!`);
    console.log('✅ QA MOBILE AUTH, 56 PRODUCTS & IMAGES PASS: Zero broken images.');

    // Empty search state + Reset Filters
    const searchInput = mobilePage.locator('input[placeholder*="Search RO"]');
    await searchInput.fill('zzzznonexistent');
    await mobilePage.waitForSelector('text=Reset Filters', { timeout: 5000 });
    await mobilePage.click('text=Reset Filters');
    await mobilePage.waitForSelector('text=56 items', { timeout: 5000 });

    // Category filter + Product Detail + Lightbox zoom
    await mobilePage.click('text=RO Purifiers');
    await mobilePage.waitForSelector('text=10 items', { timeout: 5000 });
    await searchInput.fill('CrystalPro');
    await mobilePage.click('text=AquaPure CrystalPro Alkaline 10L RO');
    await mobilePage.waitForSelector('text=Technical Specifications', { timeout: 10000 });
    await mobilePage.click('text=Tap to zoom');
    await mobilePage.waitForTimeout(300);
    // Close lightbox via back/close icon or escape
    await mobilePage.keyboard.press('Escape');
    await mobilePage.click('text=Add ₹14,299');
    await mobilePage.waitForSelector('text=Hello, Priya', { timeout: 10000 });
    console.log('✅ QA EMPTY STATE, CATEGORY FILTER & LIGHTBOX PASS.');

    // =========================================================================
    // 3. CART MANAGEMENT + OSM MAP PICKER + PAYMENT FAILURE & SUCCESS
    // =========================================================================
    await mobilePage.click('[role="tab"]:has-text("Cart"), div:text-is("Cart")');
    await mobilePage.waitForSelector('text=Proceed to Checkout', { timeout: 10000 });
    await mobilePage.click('text=Proceed to Checkout');
    await mobilePage.waitForSelector('text=Checkout & Payment', { timeout: 10000 });

    // Open & close OSM Map Picker
    await mobilePage.click('text=Pick on OSM Map');
    await mobilePage.waitForSelector('text=Select Delivery Location (OSM)', { timeout: 8000 });
    await mobilePage.fill(
      'input[placeholder*="Tap map above"], textarea[placeholder*="Tap map above"]',
      '77 Palm Grove, Koramangala, Bengaluru'
    );
    await mobilePage.click('text=Confirm Location & Save Address');
    await mobilePage.waitForSelector('text=Checkout & Payment', { timeout: 8000 });

    await mobilePage.fill('input[placeholder="Contact Phone Number *"]', '+91 98450 98450');

    // Test Failed Payment handling first
    await mobilePage.click('text=Pay ₹14,299 (Razorpay Test Mode)');
    await mobilePage.waitForSelector('text=Simulate Payment Failure', { timeout: 10000 });
    await mobilePage.click('text=Simulate Payment Failure');
    await mobilePage.waitForSelector('text=Payment Failed', { timeout: 15000 });
    await mobilePage.click('text=Return to App');

    // Now test Successful Payment (cart is preserved on failure!)
    await mobilePage.click('[role="tab"]:has-text("Cart"), div:text-is("Cart")');
    await mobilePage.waitForSelector('text=Proceed to Checkout', { timeout: 10000 });
    await mobilePage.click('text=Proceed to Checkout');
    await mobilePage.fill('input[placeholder="Contact Phone Number *"]', '+91 98450 98450');
    await mobilePage.click('text=Pay ₹14,299 (Razorpay Test Mode)');
    await mobilePage.waitForSelector('text=Simulate Payment Success', { timeout: 10000 });
    await mobilePage.click('text=Simulate Payment Success');

    await mobilePage.waitForSelector('text=Order Placed Successfully!', { timeout: 15000 });
    const bodyText = await mobilePage.locator('body').innerText();
    const orderMatch = bodyText.match(/AQP-\d{8}-\d{4}/);
    assert.ok(orderMatch, 'Missing generated AQP order ID');
    const createdOrderId = orderMatch[0];
    console.log('✅ QA OSM PICKER, FAILED PAYMENT & SUCCESS ORDER PASS:', createdOrderId);

    // =========================================================================
    // 4. REAL-TIME ADMIN SYNC -> STATUS UPDATE -> CUSTOMER LIVE TRACKING
    // =========================================================================
    await adminPage.waitForSelector(`text=${createdOrderId}`, { timeout: 12000 });
    const statusSelect = adminPage.locator(`select[aria-label="Update status for ${createdOrderId}"]`);
    await statusSelect.selectOption('shipped');
    await adminPage.waitForSelector(`text=Order ${createdOrderId} updated to shipped`, { timeout: 8000 });

    await mobilePage.click('text=Track Order in App');
    await mobilePage.click('[role="tab"]:has-text("Orders"), div:text-is("Orders")');
    await mobilePage.waitForSelector(`text=${createdOrderId}`, { timeout: 10000 });
    await mobilePage.waitForSelector('text=SHIPPED', { timeout: 10000 });
    console.log('✅ QA REAL-TIME ORDER SYNC (MOBILE <-> ADMIN) PASS.');

    // =========================================================================
    // 5. ADMIN PRODUCT CRUD & CUSTOMERS / DEALERS TABS
    // =========================================================================
    await adminPage.click('button:has-text("Products (Catalog)")');
    await adminPage.waitForSelector('text=Add Product', { timeout: 10000 });
    await adminPage.click('text=Add Product');
    await adminPage.fill('form input[type="text"]', 'AquaPure QA Test Mini RO');
    await adminPage.fill('form textarea', 'QA temporary test purifier created in Admin CRUD test.');
    await adminPage.click('text=Save Product');
    await adminPage.waitForSelector('text=AquaPure QA Test Mini RO', { timeout: 10000 });
    adminPage.once('dialog', (d) => d.accept());
    await adminPage.click('button[aria-label="Delete AquaPure QA Test Mini RO"]');
    await adminPage.waitForSelector('text=Deleted AquaPure QA Test Mini RO', { timeout: 8000 });

    await adminPage.click('button:has-text("Customers")');
    await adminPage.waitForSelector('text=Priya Nair', { timeout: 8000 });
    await adminPage.click('button:has-text("Dealers (B2B)")');
    await adminPage.waitForSelector('text=HydroTech Distributors Pvt Ltd', { timeout: 8000 });
    console.log('✅ QA ADMIN PRODUCT CRUD, CUSTOMERS & DEALERS TABS PASS.');

    // =========================================================================
    // 6. SERVICE BOOKING -> SERVICE DESK -> NOTIFICATIONS -> DARK MODE -> DEALER
    // =========================================================================
    await mobilePage.click('[role="tab"]:has-text("Service"), div:text-is("Service")');
    await mobilePage.waitForSelector('text=Book Certified Technician', { timeout: 10000 });
    await mobilePage.fill(
      'textarea[placeholder="Service Address *"], input[placeholder="Service Address *"]',
      '77 Palm Grove, Koramangala, Bengaluru'
    );
    await mobilePage.click('text=Book Service Visit');
    await mobilePage.waitForSelector('text=Service request SRV-', { timeout: 12000 });

    await adminPage.click('button:has-text("Service Desk")');
    await adminPage.locator('tr:has-text("Priya Nair") button:has-text("Approve")').first().click();
    await mobilePage.waitForSelector('text=APPROVED', { timeout: 10000 });

    // Profile, Notifications, Dark mode, Logout
    await mobilePage.click('[role="tab"]:has-text("Profile"), div:text-is("Profile")');
    await mobilePage.waitForSelector('text=Dark Mode', { timeout: 10000 });
    await mobilePage.click('text=Notifications (');
    await mobilePage.waitForSelector('div:text-is("Notifications")', { timeout: 8000 });
    await mobilePage.click('[data-testid="notif-back-btn"]');
    await mobilePage.waitForSelector('text=Sign Out', { timeout: 8000 });
    await mobilePage.click('text=Sign Out');

    // Dealer login & Wholesale Portal
    await mobilePage.waitForSelector('text=Dealer (B2B)', { timeout: 10000 });
    await mobilePage.click('text=Dealer (B2B)');
    await mobilePage.fill('input[placeholder="Email Address *"]', 'dealer@aquapure.in');
    await mobilePage.fill('input[placeholder="Password (min 6 chars) *"]', 'AquaDealer!2026');
    await mobilePage.click('[data-testid="auth-submit-btn"]');
    await mobilePage.waitForSelector('text=B2B WHOLESALE PORTAL', { timeout: 15000 });
    await mobilePage.click('text=+ 5 Bulk');
    await mobilePage.click('[role="tab"]:has-text("Bulk Cart"), div:text-is("Bulk Cart")');
    await mobilePage.waitForSelector('text=Wholesale Bulk Cart', { timeout: 10000 });
    console.log('✅ QA SERVICE DESK, NOTIFICATIONS, PROFILE & DEALER PASS.');

    console.log('\nConsole/Page Errors Summary:');
    console.log('Admin errors:', adminErrors.length ? adminErrors : 'NONE');
    console.log('Mobile errors:', mobileErrors.length ? mobileErrors : 'NONE');
    assert.equal(adminErrors.length, 0, `Admin runtime errors: ${adminErrors.join('; ')}`);
    assert.equal(mobileErrors.length, 0, `Mobile runtime errors: ${mobileErrors.join('; ')}`);
  } catch (err) {
    console.error('Admin console errors:', adminErrors);
    console.error('Mobile console errors:', mobileErrors);
    throw err;
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('❌ Comprehensive QA failed:', err);
  process.exit(1);
});
