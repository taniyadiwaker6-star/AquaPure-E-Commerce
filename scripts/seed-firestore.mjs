/**
 * AquaPure — Firestore & Auth Seed Script
 * Seeds all 56 products, plus demo Admin, Customer, and Dealer accounts + sample orders/service requests.
 *
 * Usage:
 *   Emulator mode: node aquapure/scripts/seed-firestore.mjs --emulator
 *   Production mode: node aquapure/scripts/seed-firestore.mjs (requires .env.local Firebase keys + ADMIN_SEED_EMAIL/PASSWORD)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PRODUCTS } from './catalog-data.mjs';

const require = createRequire(import.meta.url);
const { initializeApp } = require('../admin/node_modules/firebase/app');
const {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} = require('../admin/node_modules/firebase/auth');
const {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
} = require('../admin/node_modules/firebase/firestore');

// Load env file if present
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.resolve('aquapure/admin/.env.local'));
loadEnvFile(path.resolve('aquapure/.env'));

const useEmulator =
  process.argv.includes('--emulator') ||
  process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true';

const projectId =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  process.env.FIREBASE_PROJECT_ID ||
  'aquapure-demo-local';

const firebaseConfig = useEmulator
  ? {
      apiKey: 'fake-api-key-for-emulator',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket: `${projectId}.firebasestorage.app`,
      messagingSenderId: '123456789012',
      appId: '1:123456789012:web:aquapurelocal',
    }
  : {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    };

if (!useEmulator && !firebaseConfig.apiKey) {
  console.error(
    'Missing Firebase configuration. Set NEXT_PUBLIC_FIREBASE_* in aquapure/admin/.env.local or run with --emulator.'
  );
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  console.log(`Connected to Firebase Emulator (project: ${projectId})`);
} else {
  console.log(`Connected to Firebase Production (project: ${projectId})`);
}

async function ensureUser(email, password) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  } catch {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  }
}

async function run() {
  const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@aquapure.in';
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'AquaAdmin!2026';

  let customerUid = 'demo-customer-uid';
  let dealerUid = 'demo-dealer-uid';

  if (useEmulator) {
    customerUid = await ensureUser('customer@aquapure.in', 'AquaUser!2026');
    await setDoc(doc(db, 'customers', customerUid), {
      uid: customerUid,
      name: 'Aarav Sharma',
      email: 'customer@aquapure.in',
      phone: '+91 98765 43210',
      role: 'customer',
      referralCode: 'AQUA-AARAV26',
      addresses: [
        {
          id: 'addr-1',
          label: 'Home',
          fullAddress: '402 Crystal Heights, Indiranagar 100ft Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560038',
          lat: 12.9716,
          lng: 77.6412,
          isDefault: true,
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    dealerUid = await ensureUser('dealer@aquapure.in', 'AquaDealer!2026');
    await setDoc(doc(db, 'dealers', dealerUid), {
      uid: dealerUid,
      businessName: 'HydroTech Distributors Pvt Ltd',
      contactName: 'Rohan Verma',
      email: 'dealer@aquapure.in',
      phone: '+91 98111 22334',
      gstNumber: '29AABCH1234F1Z5',
      role: 'dealer',
      status: 'active',
      discountTier: 'wholesale',
      address: 'Plot 18, Peenya Industrial Area Phase 2',
      city: 'Bengaluru',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Ensure Admin account & provision admins/{uid}
  const adminUid = await ensureUser(adminEmail, adminPassword);
  if (useEmulator) {
    const adminDocUrl = `http://127.0.0.1:8080/v1/projects/${projectId}/databases/(default)/documents/admins?documentId=${adminUid}`;
    const res = await fetch(adminDocUrl, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          uid: { stringValue: adminUid },
          name: { stringValue: 'AquaPure Operations Admin' },
          email: { stringValue: adminEmail },
          role: { stringValue: 'admin' },
          createdAt: { timestampValue: new Date().toISOString() },
        },
      }),
    });
    if (!res.ok) {
      const patchRes = await fetch(
        `http://127.0.0.1:8080/v1/projects/${projectId}/databases/(default)/documents/admins/${adminUid}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer owner',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fields: {
              uid: { stringValue: adminUid },
              name: { stringValue: 'AquaPure Operations Admin' },
              email: { stringValue: adminEmail },
              role: { stringValue: 'admin' },
            },
          }),
        }
      );
      if (!patchRes.ok) {
        throw new Error(`Failed to seed admin role in emulator: ${await patchRes.text()}`);
      }
    }
  }
  console.log(`Admin authenticated (${adminEmail}, uid: ${adminUid})`);

  // Seed all 56 products
  let count = 0;
  for (const p of PRODUCTS) {
    await setDoc(doc(db, 'products', p.id), {
      id: p.id,
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      category: p.category,
      price: p.price,
      originalPrice: p.originalPrice,
      wholesalePrice: p.wholesalePrice,
      minBulkQty: p.minBulkQty,
      stock: p.stock,
      inStock: p.inStock,
      rating: p.rating,
      reviewCount: p.reviewCount,
      featured: p.featured,
      imageUrl: p.imageUrl,
      description: p.description,
      specifications: p.specifications,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }
  console.log(`Seeded ${count} products into Firestore.`);

  if (useEmulator) {
    // Sign in as customer to create sample customer order & service request
    await signInWithEmailAndPassword(auth, 'customer@aquapure.in', 'AquaUser!2026');

    await setDoc(doc(db, 'orders', 'AQP-20261202-1001'), {
      orderId: 'AQP-20261202-1001',
      userId: customerUid,
      userRole: 'customer',
      customerDetails: {
        name: 'Aarav Sharma',
        email: 'customer@aquapure.in',
        phone: '+91 98765 43210',
        address: '402 Crystal Heights, Indiranagar 100ft Road, Bengaluru - 560038',
        city: 'Bengaluru',
        pincode: '560038',
        lat: 12.9716,
        lng: 77.6412,
      },
      items: [
        {
          productId: 'ro-01',
          name: 'AquaPure Apex 12L RO+UV+UF+TDS Mineralizer',
          imageUrl: '/products/ro-01.png',
          category: 'RO Purifiers',
          quantity: 1,
          unitPrice: 16499,
          totalPrice: 16499,
        },
      ],
      totalQuantity: 1,
      subtotal: 16499,
      taxAmount: 0,
      shippingFee: 0,
      totalAmount: 16499,
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      paymentDetails: {
        razorpayOrderId: 'order_demo_1001',
        razorpayPaymentId: 'pay_demo_1001',
        mode: 'test_fallback',
      },
      orderStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'serviceRequests', 'SRV-20261202-5001'), {
      requestId: 'SRV-20261202-5001',
      customerId: customerUid,
      customerName: 'Aarav Sharma',
      customerEmail: 'customer@aquapure.in',
      customerPhone: '+91 98765 43210',
      productName: 'AquaPure Apex 12L RO+UV+UF+TDS Mineralizer',
      serviceType: 'RO Filter Replacement',
      preferredDate: '2026-12-05',
      preferredSlot: '10:00 AM - 01:00 PM',
      address: '402 Crystal Heights, Indiranagar 100ft Road, Bengaluru - 560038',
      lat: 12.9716,
      lng: 77.6412,
      notes: 'TDS reading rose above 140 ppm; annual filter kit replacement needed.',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Sign in as dealer to create sample dealer wholesale order
    await signInWithEmailAndPassword(auth, 'dealer@aquapure.in', 'AquaDealer!2026');

    await setDoc(doc(db, 'orders', 'AQP-20261202-1002'), {
      orderId: 'AQP-20261202-1002',
      userId: dealerUid,
      userRole: 'dealer',
      customerDetails: {
        name: 'Rohan Verma',
        businessName: 'HydroTech Distributors Pvt Ltd',
        email: 'dealer@aquapure.in',
        phone: '+91 98111 22334',
        address: 'Plot 18, Peenya Industrial Area Phase 2, Bengaluru',
        city: 'Bengaluru',
        pincode: '560058',
      },
      items: [
        {
          productId: 'ro-02',
          name: 'AquaPure CrystalPro Alkaline 10L RO',
          imageUrl: '/products/ro-02.png',
          category: 'RO Purifiers',
          quantity: 5,
          unitPrice: 10200,
          totalPrice: 51000,
        },
      ],
      totalQuantity: 5,
      subtotal: 51000,
      taxAmount: 0,
      shippingFee: 0,
      totalAmount: 51000,
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      paymentDetails: {
        razorpayOrderId: 'order_demo_1002',
        razorpayPaymentId: 'pay_demo_1002',
        mode: 'test_fallback',
      },
      orderStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Sign back in as admin to approve dealer order & send welcome notification
    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);

    await updateDoc(doc(db, 'orders', 'AQP-20261202-1002'), {
      orderStatus: 'approved',
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'notifications', 'notif-welcome-1'), {
      userId: customerUid,
      title: 'Welcome to AquaPure',
      body: 'Explore 56+ RO, UV, UF purifiers and track orders & service visits in real time.',
      type: 'system',
      read: false,
      createdAt: serverTimestamp(),
    });

    console.log('Seeded demo customer, dealer, 2 orders, 1 service request, and 1 notification.');
  }

  process.exit(0);
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
