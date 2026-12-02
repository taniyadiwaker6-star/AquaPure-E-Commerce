# AquaPure — Water Purifier E-Commerce & Service Management Platform

Full-stack, real-time water purifier commerce, B2B dealer portal, service desk, and AI marketing automation platform built with **React Native (Expo)**, **Next.js 16 + Tailwind CSS**, **Firebase Auth & Cloud Firestore**, **Razorpay Test Mode**, **OpenStreetMap**, **EmailJS**, and **n8n**.

---

## Architecture Overview

```
aquapure/
├── mobile/                  # React Native Expo Android/iOS Mobile App
│   ├── assets/products/     # 56 studio PNG product images (zero broken links)
│   └── src/
│       ├── context/         # Real-time Firestore Auth, Role, Cart & Listeners
│       ├── screens/         # Customer & Dealer flows, OSM Map, Razorpay Checkout
│       ├── services/        # Firebase, Expo Push/FCM, EmailJS, Razorpay
│       └── data/            # 56-product catalog & static asset map
├── admin/                   # Next.js App Router + Tailwind Admin Dashboard (Vercel)
│   ├── public/products/     # Hosted studio PNGs for all 56 products
│   └── src/
│       ├── app/api/         # Razorpay Order/Verify & Expo Push Dispatch routes
│       └── components/      # AdminShell, AnalyticsCharts, AdminDashboard
├── firebase/
│   ├── firebase.json        # Auth (9099) & Firestore (8080) emulator + rules config
│   ├── firestore.rules      # Role-based Firestore security rules
│   └── firestore.indexes.json
├── n8n/
│   ├── aquapure-daily-instagram-workflow.json   # 9-step Daily AI -> IG publisher
│   ├── aquapure-whatsapp-waha-bonus.json        # Bonus WAHA Docker WhatsApp Status
│   └── google-sheets-template.csv
└── scripts/
    ├── catalog-data.mjs             # Single source of truth for 56 products
    ├── generate-product-images.mjs  # Generates studio PNGs & mobile catalog.ts
    ├── seed-firestore.mjs           # Seeds Emulator or Production Firestore
    └── test-n8n-flow.mjs            # End-to-end AI + Image + Meta Graph verifier
```

---

## Quick Start (Local Development + Firebase Emulator)

### 1. Environment Variables
Copy `aquapure/.env.example` into:
- `aquapure/admin/.env.local`
- `aquapure/mobile/.env`

### 2. Run Firebase Emulators & Seed 56 Products
```bash
cd aquapure/firebase
npx -y firebase-tools@latest emulators:start --project aquapure-demo-local
```
In a second terminal:
```bash
node aquapure/scripts/seed-firestore.mjs --emulator
```

### 3. Start Admin Dashboard (Next.js)
```bash
cd aquapure/admin
npm install
npm run dev
```
Open `http://localhost:3000`.

### 4. Start Mobile App (Expo Android)
```bash
cd aquapure/mobile
npm install
npx expo start --android
```
Build an Android APK via EAS:
```bash
cd aquapure/mobile
npx eas build -p android --profile preview
```
Or run locally on an attached Android device / emulator (`adb devices`) with `npx expo run:android`.

---

## Production Deployment Checklist

### Firebase Setup
1. Authenticate CLI: `npx -y firebase-tools@latest login`
2. Select project: `npx -y firebase-tools@latest use <YOUR_FIREBASE_PROJECT_ID>`
3. Deploy Firestore rules & indexes:
   ```bash
   cd aquapure/firebase
   npx -y firebase-tools@latest deploy --only firestore
   ```
4. Enable **Email/Password** in Firebase Console → Authentication → Sign-in method.
5. Create an Admin user in Authentication, add a document `admins/{uid}` with `{ uid, email, name, role: "admin" }`, then run:
   ```bash
   node aquapure/scripts/seed-firestore.mjs
   ```

### Admin Deployment (Vercel)
```bash
cd aquapure/admin
npx -y vercel --prod
```
Add `NEXT_PUBLIC_FIREBASE_*`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID` in Vercel Environment Variables.

---

## Required External Credentials

| Integration | Variables Needed | Free Tier Source |
|---|---|---|
| Firebase | `NEXT_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_FIREBASE_*` | Firebase Spark Plan |
| Razorpay Test Mode | `EXPO_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay Dashboard (Test Mode) |
| EmailJS | `EXPO_PUBLIC_EMAILJS_SERVICE_ID`, `_TEMPLATE_ID`, `_PUBLIC_KEY` | EmailJS Free Tier (200 emails/mo) |
| AI Captions | `GROQ_API_KEY` or `GEMINI_API_KEY` | Groq Console / Google AI Studio |
| AI Image Gen | `HUGGINGFACE_API_TOKEN` | Hugging Face Inference API |
| Image Hosting | `IMGBB_API_KEY` or `CLOUDINARY_*` | ImgBB / Cloudinary Free Tier |
| Instagram | `META_IG_USER_ID`, `META_GRAPH_ACCESS_TOKEN` | Meta Graph API (IG Business Account) |
| Bonus WhatsApp | `WAHA_API_URL`, `WAHA_API_KEY` | Local Docker `devlikeapro/waha` |
