# AquaPure — Screen Recording Checklist (3–5 Min Demo)

1. **Introduction & Architecture (0:00 – 0:30)**
   - Show side-by-side layout: Android Mobile App (left) + Live Vercel Admin Dashboard (right).
2. **Customer Onboarding, Registration & Catalog (0:30 – 1:15)**
   - Swipe through Onboarding slides -> Register new Customer -> Land on Home Screen.
   - Search `"Alkaline"` and filter across categories (`RO Purifiers`, `UV Purifiers`, `UF Purifiers`, `Water Dispensers`, `Filters`, `Pumps`, `Spare Parts`).
   - Open a Product Detail page, tap image to demonstrate **Image Lightbox Zoom**, inspect specs, and add to cart.
3. **OpenStreetMap Picker & Razorpay Test Checkout (1:15 – 2:10)**
   - Open Cart -> Adjust quantity -> Proceed to Checkout.
   - Open **Pick on OSM Map**, drop a pin on OpenStreetMap, watch reverse-geocoded address auto-fill.
   - Complete Razorpay Test Mode Checkout -> Show Order Confirmation screen with unique Order ID.
4. **Real-Time Admin Synchronization (2:10 – 2:55)**
   - Switch to Admin Dashboard WITHOUT refreshing the browser.
   - Highlight the newly created customer order appearing live at the top of the Orders table.
   - Click **Approve** and update status to **Shipped**.
   - Switch back to Mobile App -> Show Order status timeline & instant notification updating live!
5. **Service Desk & B2B Dealer Flow (2:55 – 3:40)**
   - Book a `RO Filter Replacement` service request in the Customer app -> Approve it in Admin Service Desk.
   - Logout -> Log in via **Dealer (B2B)** tab -> Show lower wholesale prices, Min Bulk Qty, and place a bulk order.
6. **n8n AI Automation Showcase (3:40 – 4:15)**
   - Open n8n workflow (`aquapure-daily-instagram-workflow.json`), walk through Schedule -> Google Sheets -> Groq AI Caption/Hashtags -> Hugging Face Image Gen -> ImgBB -> Meta Graph API -> Error Logs.
