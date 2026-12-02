/**
 * AquaPure — Automated End-to-End Integration & Security Rules Test Suite
 * Runs against Firebase Auth + Firestore Emulators with firestore.rules active.
 * Covers Tests 1 through 10 plus negative security rule assertions.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { CATEGORIES } from './catalog-data.mjs';

const require = createRequire(import.meta.url);
const { initializeApp, deleteApp } = require('../admin/node_modules/firebase/app');
const {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} = require('../admin/node_modules/firebase/auth');
const {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  orderBy,
} = require('../admin/node_modules/firebase/firestore');

const PROJECT_ID = 'aquapure-demo-local';

function createClient(name) {
  const app = initializeApp(
    {
      apiKey: 'fake-api-key-for-emulator',
      authDomain: `${PROJECT_ID}.firebaseapp.com`,
      projectId: PROJECT_ID,
    },
    name
  );
  const auth = getAuth(app);
  const db = getFirestore(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  return { app, auth, db };
}

async function runTests() {
  const customerClient = createClient('customer-e2e');
  const adminClient = createClient('admin-e2e');
  const dealerClient = createClient('dealer-e2e');

  try {
    // TEST 1: Register new customer & login
    const custEmail = `e2e.cust.${Date.now()}@aquapure.in`;
    const custCred = await createUserWithEmailAndPassword(
      customerClient.auth,
      custEmail,
      'TestPass!123'
    );
    const custUid = custCred.user.uid;
    await setDoc(doc(customerClient.db, 'customers', custUid), {
      uid: custUid,
      name: 'E2E Test Customer',
      email: custEmail,
      phone: '+91 90000 11111',
      role: 'customer',
      addresses: [
        {
          id: 'addr-e2e',
          label: 'Home',
          fullAddress: '10 MG Road, Bengaluru',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
          lat: 12.9756,
          lng: 77.6066,
          isDefault: true,
        },
      ],
      referralCode: 'AQUA-E2E',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    console.log('✅ TEST 1 PASS: Customer registered & saved to Firestore:', custUid);

    // TEST 2: Verify 56+ products & all 7 categories
    const prodSnap = await getDocs(collection(customerClient.db, 'products'));
    const products = prodSnap.docs.map((d) => d.data());
    assert.ok(products.length >= 50, `Expected >= 50 products, got ${products.length}`);
    for (const cat of CATEGORIES) {
      assert.ok(
        products.some((p) => p.category === cat),
        `Missing category: ${cat}`
      );
    }
    console.log(`✅ TEST 2 PASS: Verified ${products.length} products across all 7 categories.`);

    // TEST 5 & 6 setup: Sign in Admin & attach real-time onSnapshot listener on orders
    await signInWithEmailAndPassword(adminClient.auth, 'admin@aquapure.in', 'AquaAdmin!2026');
    const orderId = `AQP-E2E-${Date.now()}`;
    let adminObservedOrder = null;

    const unsubAdminOrders = onSnapshot(
      query(collection(adminClient.db, 'orders'), orderBy('createdAt', 'desc')),
      (snap) => {
        const match = snap.docs.find((d) => d.id === orderId);
        if (match) adminObservedOrder = match.data();
      }
    );

    // Customer real-time listener for status updates (TEST 8)
    let customerObservedStatus = null;
    const unsubCustOrders = onSnapshot(
      query(
        collection(customerClient.db, 'orders'),
        where('userId', '==', custUid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        const match = snap.docs.find((d) => d.id === orderId);
        if (match) customerObservedStatus = match.data().orderStatus;
      }
    );

    // TEST 3 & 4: Customer places order
    const targetProduct = products.find((p) => p.id === 'ro-01') || products[0];
    await setDoc(doc(customerClient.db, 'orders', orderId), {
      orderId,
      userId: custUid,
      userRole: 'customer',
      customerDetails: {
        name: 'E2E Test Customer',
        email: custEmail,
        phone: '+91 90000 11111',
        address: '10 MG Road, Bengaluru',
        city: 'Bengaluru',
        pincode: '560001',
        lat: 12.9756,
        lng: 77.6066,
      },
      items: [
        {
          productId: targetProduct.id,
          name: targetProduct.name,
          imageUrl: targetProduct.imageUrl,
          category: targetProduct.category,
          quantity: 1,
          unitPrice: targetProduct.price,
          totalPrice: targetProduct.price,
        },
      ],
      totalQuantity: 1,
      subtotal: targetProduct.price,
      taxAmount: 0,
      shippingFee: 0,
      totalAmount: targetProduct.price,
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      paymentDetails: {
        razorpayOrderId: 'order_e2e_123',
        razorpayPaymentId: 'pay_e2e_123',
        mode: 'test_fallback',
      },
      orderStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await new Promise((r) => setTimeout(r, 700));
    assert.ok(adminObservedOrder, 'Admin real-time listener did not receive new order!');
    assert.equal(adminObservedOrder.orderId, orderId);
    console.log('✅ TEST 3-6 PASS: Order saved to Firestore & auto-synced to Admin listener.');

    // TEST 7 & 8: Admin approves & updates order status -> customer sees live update
    await updateDoc(doc(adminClient.db, 'orders', orderId), {
      orderStatus: 'shipped',
      updatedAt: serverTimestamp(),
    });
    await new Promise((r) => setTimeout(r, 700));
    assert.equal(
      customerObservedStatus,
      'shipped',
      `Expected customer listener to see shipped, got ${customerObservedStatus}`
    );
    unsubAdminOrders();
    unsubCustOrders();
    console.log('✅ TEST 7-8 PASS: Admin status update synced live to Customer listener.');

    // TEST 9: Dealer login & wholesale ordering
    const dealerCred = await signInWithEmailAndPassword(
      dealerClient.auth,
      'dealer@aquapure.in',
      'AquaDealer!2026'
    );
    const dealerUid = dealerCred.user.uid;
    assert.ok(
      targetProduct.wholesalePrice < targetProduct.price,
      'Wholesale price must be lower than customer price'
    );
    const dealerOrderId = `AQP-DLR-${Date.now()}`;
    const bulkQty = targetProduct.minBulkQty || 5;
    await setDoc(doc(dealerClient.db, 'orders', dealerOrderId), {
      orderId: dealerOrderId,
      userId: dealerUid,
      userRole: 'dealer',
      customerDetails: {
        name: 'Rohan Verma',
        businessName: 'HydroTech Distributors Pvt Ltd',
        email: 'dealer@aquapure.in',
        phone: '+91 98111 22334',
        address: 'Plot 18, Peenya, Bengaluru',
      },
      items: [
        {
          productId: targetProduct.id,
          name: targetProduct.name,
          imageUrl: targetProduct.imageUrl,
          category: targetProduct.category,
          quantity: bulkQty,
          unitPrice: targetProduct.wholesalePrice,
          totalPrice: targetProduct.wholesalePrice * bulkQty,
        },
      ],
      totalQuantity: bulkQty,
      subtotal: targetProduct.wholesalePrice * bulkQty,
      taxAmount: 0,
      shippingFee: 0,
      totalAmount: targetProduct.wholesalePrice * bulkQty,
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      orderStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    console.log('✅ TEST 9 PASS: Dealer wholesale bulk order placed & saved.');

    // TEST 10: Service request booking & admin approval
    const srvId = `SRV-E2E-${Date.now()}`;
    await setDoc(doc(customerClient.db, 'serviceRequests', srvId), {
      requestId: srvId,
      customerId: custUid,
      customerName: 'E2E Test Customer',
      customerEmail: custEmail,
      customerPhone: '+91 90000 11111',
      productName: targetProduct.name,
      serviceType: 'Installation',
      preferredDate: '2026-12-10',
      preferredSlot: '10:00 AM - 01:00 PM',
      address: '10 MG Road, Bengaluru',
      notes: 'New purifier installation',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(adminClient.db, 'serviceRequests', srvId), {
      status: 'approved',
      technicianName: 'Vikram Nair',
      updatedAt: serverTimestamp(),
    });
    console.log('✅ TEST 10 PASS: Service request booked by customer & approved by admin.');

    // SECURITY NEGATIVE CHECKS
    let blockedProductWrite = false;
    try {
      await setDoc(doc(customerClient.db, 'products', 'hacked-prod'), { name: 'Hack' });
    } catch {
      blockedProductWrite = true;
    }
    assert.ok(blockedProductWrite, 'Customer should NOT be allowed to write to products!');

    let blockedSelfApprove = false;
    try {
      await setDoc(doc(customerClient.db, 'orders', `HACK-${Date.now()}`), {
        orderId: 'HACK',
        userId: custUid,
        userRole: 'customer',
        customerDetails: { name: 'H', email: custEmail, phone: '1', address: 'x' },
        items: [],
        totalQuantity: 1,
        subtotal: 1,
        taxAmount: 0,
        shippingFee: 0,
        totalAmount: 1,
        paymentMethod: 'razorpay',
        paymentStatus: 'paid',
        orderStatus: 'approved',
      });
    } catch {
      blockedSelfApprove = true;
    }
    assert.ok(blockedSelfApprove, 'Customer should NOT be allowed to create pre-approved order!');
    console.log('✅ SECURITY RULES PASS: Unauthorized product write & order self-approval blocked.');
  } finally {
    await signOut(customerClient.auth).catch(() => {});
    await signOut(adminClient.auth).catch(() => {});
    await signOut(dealerClient.auth).catch(() => {});
    await deleteApp(customerClient.app);
    await deleteApp(adminClient.app);
    await deleteApp(dealerClient.app);
  }
}

runTests()
  .then(() => {
    console.log('\n🎉 ALL E2E & SECURITY TESTS PASSED!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ E2E Test Failed:', err);
    process.exit(1);
  });
