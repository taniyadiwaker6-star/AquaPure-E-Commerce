/**
 * Generates 56 crisp studio-grade 600x600 PNG product images matching every product ID,
 * category silhouette, color tone, and technical badge.
 * Outputs to both aquapure/admin/public/products/ and aquapure/mobile/assets/products/
 * plus generates aquapure/mobile/src/data/productAssets.ts static require map.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PRODUCTS, CATEGORIES } from './catalog-data.mjs';

const require = createRequire(import.meta.url);
const { Resvg } = require('../admin/node_modules/@resvg/resvg-js');

const adminDir = path.resolve('aquapure/admin/public/products');
const mobileDir = path.resolve('aquapure/mobile/assets/products');
const mobileDataDir = path.resolve('aquapure/mobile/src/data');

fs.mkdirSync(adminDir, { recursive: true });
fs.mkdirSync(mobileDir, { recursive: true });
fs.mkdirSync(mobileDataDir, { recursive: true });

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSilhouette(p) {
  const isDark = ['#0A2540', '#0F172A', '#1E293B', '#0F3D6E', '#334155'].includes(p.bodyTone);
  const stroke = isDark ? '#38BDF8' : '#0A2540';
  const secondary = isDark ? '#1E3A5F' : '#E2E8F0';
  const textCol = isDark ? '#FFFFFF' : '#0A2540';

  switch (p.category) {
    case 'RO Purifiers':
      return `
        <!-- Main Purifier Body -->
        <rect x="175" y="105" width="250" height="350" rx="28" fill="${p.bodyTone}" stroke="${stroke}" stroke-width="4"/>
        <!-- Gloss Side Panel -->
        <path d="M175 133 Q175 105 203 105 L245 105 L245 455 L203 455 Q175 455 175 427 Z" fill="${p.accent}" opacity="0.16"/>
        <!-- Digital TDS Fascia -->
        <rect x="215" y="135" width="170" height="72" rx="14" fill="#061628" stroke="${p.accent}" stroke-width="2.5"/>
        <circle cx="242" cy="171" r="11" fill="${p.accent}" opacity="0.9"/>
        <text x="266" y="166" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#94A3B8">TDS OUTPUT</text>
        <text x="266" y="191" font-family="Arial, sans-serif" font-size="22" font-weight="800" fill="#38BDF8">048 ppm</text>
        <!-- Translucent Water Storage Window -->
        <rect x="205" y="232" width="190" height="145" rx="18" fill="${secondary}" stroke="${p.accent}" stroke-width="2"/>
        <path d="M207 305 Q250 285 300 305 T393 305 L393 360 Q393 375 377 375 L223 375 Q207 375 207 360 Z" fill="${p.accent}" opacity="0.55"/>
        <path d="M207 325 Q255 310 300 325 T393 325 L393 360 Q393 375 377 375 L223 375 Q207 375 207 360 Z" fill="#0284C7" opacity="0.45"/>
        <!-- Tap Assembly -->
        <rect x="284" y="392" width="32" height="36" rx="6" fill="${p.accent}"/>
        <rect x="275" y="424" width="50" height="14" rx="7" fill="${stroke}"/>
        <path d="M300 442 Q292 465 300 475 Q308 465 300 442 Z" fill="#00B4D8"/>
      `;
    case 'UV Purifiers':
      return `
        <!-- Sleek UV Chassis -->
        <rect x="160" y="130" width="280" height="305" rx="30" fill="${p.bodyTone}" stroke="${stroke}" stroke-width="4"/>
        <!-- UV Quartz Glow Ring -->
        <circle cx="300" cy="240" r="68" fill="#0A2540" stroke="${p.accent}" stroke-width="6"/>
        <circle cx="300" cy="240" r="46" fill="${p.accent}" opacity="0.28"/>
        <circle cx="300" cy="240" r="24" fill="${p.accent}"/>
        <text x="300" y="246" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="800" fill="#FFFFFF">UV-C</text>
        <!-- Status Bar -->
        <rect x="210" y="335" width="180" height="34" rx="10" fill="${secondary}"/>
        <circle cx="235" cy="352" r="6" fill="#10B981"/>
        <text x="252" y="357" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="${textCol}">254nm ACTIVE</text>
        <!-- Spout -->
        <rect x="288" y="388" width="24" height="34" rx="5" fill="${p.accent}"/>
        <path d="M300 432 Q293 452 300 460 Q307 452 300 432 Z" fill="#00B4D8"/>
      `;
    case 'UF Purifiers':
      return `
        <!-- Upper Chamber -->
        <rect x="195" y="105" width="210" height="150" rx="20" fill="#E0F7FA" stroke="${stroke}" stroke-width="3.5" opacity="0.92"/>
        <rect x="188" y="95" width="224" height="24" rx="12" fill="${p.accent}"/>
        <!-- UF Cartridge Inside -->
        <rect x="276" y="138" width="48" height="105" rx="10" fill="#FFFFFF" stroke="${p.accent}" stroke-width="3"/>
        <line x1="286" y1="154" x2="314" y2="154" stroke="${p.accent}" stroke-width="3"/>
        <line x1="286" y1="172" x2="314" y2="172" stroke="${p.accent}" stroke-width="3"/>
        <line x1="286" y1="190" x2="314" y2="190" stroke="${p.accent}" stroke-width="3"/>
        <!-- Lower Storage Tank -->
        <rect x="190" y="255" width="220" height="185" rx="22" fill="${p.bodyTone}" stroke="${stroke}" stroke-width="4"/>
        <path d="M194 340 Q250 320 300 340 T406 340 L406 418 Q406 436 388 436 L212 436 Q194 436 194 418 Z" fill="${p.accent}" opacity="0.45"/>
        <!-- Chrome Faucet -->
        <rect x="285" y="385" width="30" height="24" rx="6" fill="${stroke}"/>
        <rect x="275" y="406" width="50" height="10" rx="5" fill="${p.accent}"/>
      `;
    case 'Water Dispensers':
      return `
        <!-- Dispenser Tower -->
        <rect x="200" y="105" width="200" height="365" rx="22" fill="${p.bodyTone}" stroke="${stroke}" stroke-width="4"/>
        <!-- Top Bottle / Collar -->
        <rect x="245" y="75" width="110" height="34" rx="10" fill="${p.accent}" opacity="0.85"/>
        <!-- Recessed Tap Alcove -->
        <rect x="222" y="160" width="156" height="115" rx="14" fill="#061628" stroke="${p.accent}" stroke-width="2.5"/>
        <!-- 3 Taps: Hot / Normal / Cold -->
        <rect x="245" y="176" width="20" height="34" rx="5" fill="#EF4444"/>
        <rect x="290" y="176" width="20" height="34" rx="5" fill="#E2E8F0"/>
        <rect x="335" y="176" width="20" height="34" rx="5" fill="#00B4D8"/>
        <!-- Glass Silhouette -->
        <path d="M282 222 L318 222 L312 262 L288 262 Z" fill="#38BDF8" opacity="0.65"/>
        <!-- Lower Cooling Cabinet -->
        <rect x="222" y="295" width="156" height="150" rx="12" fill="${secondary}" stroke="${p.accent}" stroke-width="2"/>
        <line x1="356" y1="345" x2="356" y2="395" stroke="${p.accent}" stroke-width="5" stroke-linecap="round"/>
      `;
    case 'Filters':
      return `
        <!-- Filter Cartridge Cylinder -->
        <rect x="220" y="110" width="160" height="340" rx="26" fill="${p.bodyTone}" stroke="${stroke}" stroke-width="4"/>
        <rect x="215" y="105" width="170" height="36" rx="12" fill="${p.accent}"/>
        <rect x="215" y="420" width="170" height="36" rx="12" fill="${p.accent}"/>
        <!-- Ribbed / Pleated Core -->
        <rect x="240" y="162" width="120" height="238" rx="10" fill="${secondary}"/>
        <line x1="255" y1="175" x2="255" y2="388" stroke="${p.accent}" stroke-width="5"/>
        <line x1="278" y1="175" x2="278" y2="388" stroke="${p.accent}" stroke-width="5"/>
        <line x1="300" y1="175" x2="300" y2="388" stroke="${p.accent}" stroke-width="5"/>
        <line x1="322" y1="175" x2="322" y2="388" stroke="${p.accent}" stroke-width="5"/>
        <line x1="345" y1="175" x2="345" y2="388" stroke="${p.accent}" stroke-width="5"/>
        <!-- Center Band -->
        <rect x="226" y="250" width="148" height="58" rx="8" fill="#0A2540"/>
        <text x="300" y="285" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="800" fill="#38BDF8">AQUAPURE</text>
      `;
    case 'Pumps':
      return `
        <!-- Heavy-Duty Booster Pump Motor -->
        <rect x="170" y="185" width="230" height="165" rx="34" fill="${p.bodyTone}" stroke="${stroke}" stroke-width="4"/>
        <!-- Cooling Fins -->
        <line x1="205" y1="205" x2="205" y2="330" stroke="${p.accent}" stroke-width="6" stroke-linecap="round"/>
        <line x1="225" y1="205" x2="225" y2="330" stroke="${p.accent}" stroke-width="6" stroke-linecap="round"/>
        <line x1="245" y1="205" x2="245" y2="330" stroke="${p.accent}" stroke-width="6" stroke-linecap="round"/>
        <!-- Diaphragm Pump Head -->
        <circle cx="385" cy="268" r="76" fill="#0A2540" stroke="${p.accent}" stroke-width="5"/>
        <circle cx="385" cy="268" r="44" fill="${p.accent}" opacity="0.35"/>
        <circle cx="385" cy="215" r="9" fill="#E2E8F0"/>
        <circle cx="340" cy="296" r="9" fill="#E2E8F0"/>
        <circle cx="430" cy="296" r="9" fill="#E2E8F0"/>
        <!-- Inlet / Outlet Ports -->
        <rect x="366" y="155" width="38" height="36" rx="6" fill="#D97706"/>
        <rect x="366" y="346" width="38" height="36" rx="6" fill="#D97706"/>
        <!-- Mounting Base -->
        <rect x="195" y="362" width="180" height="24" rx="8" fill="#334155"/>
      `;
    default: // Spare Parts
      return `
        <!-- Modular Engineering Component -->
        <rect x="180" y="135" width="240" height="285" rx="28" fill="${p.bodyTone}" stroke="${stroke}" stroke-width="4"/>
        <circle cx="300" cy="245" r="72" fill="${p.accent}" opacity="0.18" stroke="${p.accent}" stroke-width="4"/>
        <rect x="235" y="210" width="130" height="70" rx="14" fill="#0A2540"/>
        <text x="300" y="253" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="800" fill="#38BDF8">PRO PART</text>
        <rect x="220" y="342" width="160" height="34" rx="10" fill="${secondary}"/>
        <text x="300" y="365" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="${textCol}">${esc(p.sku)}</text>
      `;
  }
}

function buildSvg(p) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F0F9FF"/>
        <stop offset="55%" stop-color="#E0F2FE"/>
        <stop offset="100%" stop-color="#BAE6FD"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="45%" r="48%">
        <stop offset="0%" stop-color="${p.accent}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- Studio Backdrop -->
    <rect width="600" height="600" fill="url(#bg)"/>
    <circle cx="300" cy="270" r="240" fill="url(#glow)"/>

    <!-- Floor Studio Shadow -->
    <ellipse cx="300" cy="488" rx="145" ry="20" fill="#0A2540" opacity="0.14"/>

    <!-- Top-Left Category Pill -->
    <rect x="30" y="28" width="180" height="38" rx="19" fill="#0A2540"/>
    <text x="120" y="53" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">${esc(p.category.toUpperCase())}</text>

    <!-- Top-Right Spec Badge -->
    <rect x="385" y="28" width="185" height="38" rx="19" fill="${p.accent}"/>
    <text x="477" y="53" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="800" fill="#FFFFFF">${esc(p.badge)}</text>

    <!-- Product Silhouette -->
    ${renderSilhouette(p)}

    <!-- Bottom Caption Strip -->
    <rect x="30" y="522" width="540" height="52" rx="14" fill="#FFFFFF" opacity="0.92"/>
    <text x="300" y="554" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="800" fill="#0A2540">${esc(p.name.slice(0, 44))}</text>
  </svg>`;
}

let assetLines = [
  '// Auto-generated static asset map for AquaPure React Native mobile app',
  'export const PRODUCT_ASSETS: Record<string, any> = {',
];

for (const p of PRODUCTS) {
  const svg = buildSvg(p);
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 600 } });
  const pngBuffer = resvg.render().asPng();

  fs.writeFileSync(path.join(adminDir, `${p.id}.png`), pngBuffer);
  fs.writeFileSync(path.join(mobileDir, `${p.id}.png`), pngBuffer);
  assetLines.push(`  '${p.id}': require('../../assets/products/${p.id}.png'),`);
}

assetLines.push('};');
assetLines.push('');
fs.writeFileSync(path.join(mobileDataDir, 'productAssets.ts'), assetLines.join('\n'));

const tsCatalog = [
  '// Auto-generated from aquapure/scripts/catalog-data.mjs',
  "import type { Product } from '../types';",
  `export const CATEGORIES = ${JSON.stringify(CATEGORIES, null, 2)} as const;`,
  `export const DEFAULT_PRODUCTS: Product[] = ${JSON.stringify(PRODUCTS, null, 2)};`,
  '',
].join('\n');
fs.writeFileSync(path.join(mobileDataDir, 'catalog.ts'), tsCatalog);

const adminDataDir = path.resolve('aquapure/admin/src/data');
fs.mkdirSync(adminDataDir, { recursive: true });
const adminTsCatalog = [
  '// Auto-generated from aquapure/scripts/catalog-data.mjs',
  "import type { Product } from '@/types/aquapure';",
  `export const DEFAULT_PRODUCTS: Product[] = ${JSON.stringify(PRODUCTS, null, 2)} as unknown as Product[];`,
  '',
].join('\n');
fs.writeFileSync(path.join(adminDataDir, 'catalog.ts'), adminTsCatalog);

console.log(`Generated ${PRODUCTS.length} studio PNG images and mobile/admin catalog.ts.`);
