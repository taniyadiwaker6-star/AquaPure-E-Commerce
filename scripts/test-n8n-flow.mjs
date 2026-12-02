/**
 * Verification script for the n8n AI Automation Pipeline (Test 11 & Test 12).
 * Exercises the exact external endpoints used in aquapure/n8n/aquapure-daily-instagram-workflow.json:
 *   1. Groq (or Gemini) AI Caption + Hashtag generation
 *   2. Hugging Face FLUX.1-schnell Promotional Image generation
 *   3. ImgBB public image upload
 *   4. Meta Graph API credential check (if META_IG_USER_ID + META_GRAPH_ACCESS_TOKEN are provided)
 *
 * Never fakes responses: explicitly reports skipped steps when credentials are missing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS } from './catalog-data.mjs';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const idx = t.indexOf('=');
    if (idx === -1) continue;
    const k = t.slice(0, idx).trim();
    const v = t.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k] && !v.startsWith('your_')) process.env[k] = v;
  }
}

loadEnvFile(path.resolve('aquapure/.env'));
loadEnvFile(path.resolve('aquapure/admin/.env.local'));

const product = PRODUCTS[0];
console.log(`Testing n8n pipeline for product: ${product.name} (${product.id})`);

async function main() {
  let caption = null;
  let hashtags = null;
  let imageUrl = null;

  // 1. Caption & Hashtag via Groq or Gemini
  if (process.env.GROQ_API_KEY) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 220,
        messages: [
          {
            role: 'system',
            content: 'Write a crisp 80-word Instagram caption for AquaPure water purifier.',
          },
          {
            role: 'user',
            content: `${product.name} | ₹${product.price} | ${product.description}`,
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Groq API error: ${JSON.stringify(data)}`);
    caption = data.choices?.[0]?.message?.content?.trim();
    console.log('✅ Groq Caption Generated:\n', caption);
  } else if (process.env.GEMINI_API_KEY) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Write an 80-word Instagram caption and 10 hashtags for AquaPure product: ${product.name} (₹${product.price}). ${product.description}`,
                },
              ],
            },
          ],
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(`Gemini API error: ${JSON.stringify(data)}`);
    caption = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    console.log('✅ Gemini Caption Generated:\n', caption);
  } else {
    console.log('⏭️  Skipped AI Caption: neither GROQ_API_KEY nor GEMINI_API_KEY is configured.');
  }

  // 2. Hugging Face Image Generation
  if (process.env.HUGGINGFACE_API_TOKEN) {
    const res = await fetch(
      'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.HUGGINGFACE_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: `Studio commercial product photo of ${product.name}, modern white and navy blue water purifier with glowing aqua LED, clean marble countertop, 8k`,
        }),
      }
    );
    if (!res.ok) throw new Error(`Hugging Face error ${res.status}: ${await res.text()}`);
    const buf = Buffer.from(await res.arrayBuffer());
    console.log(`✅ Hugging Face Image Generated (${buf.length} bytes)`);

    if (process.env.IMGBB_API_KEY) {
      const form = new FormData();
      form.append('image', new Blob([buf], { type: 'image/png' }), `${product.id}.png`);
      const up = await fetch(`https://api.imgbb.com/1/upload?key=${process.env.IMGBB_API_KEY}`, {
        method: 'POST',
        body: form,
      });
      const upJson = await up.json();
      if (!up.ok) throw new Error(`ImgBB upload failed: ${JSON.stringify(upJson)}`);
      imageUrl = upJson.data?.url;
      console.log('✅ ImgBB Public URL:', imageUrl);
    } else {
      console.log('⏭️  Skipped ImgBB upload: IMGBB_API_KEY is not configured.');
    }
  } else {
    console.log('⏭️  Skipped AI Image Gen: HUGGINGFACE_API_TOKEN is not configured.');
  }

  // 3. Meta Graph API verification (never faked)
  if (process.env.META_IG_USER_ID && process.env.META_GRAPH_ACCESS_TOKEN) {
    const verifyRes = await fetch(
      `https://graph.facebook.com/v21.0/${process.env.META_IG_USER_ID}?fields=username,id&access_token=${process.env.META_GRAPH_ACCESS_TOKEN}`
    );
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok) throw new Error(`Meta Graph API error: ${JSON.stringify(verifyData)}`);
    console.log('✅ Meta Instagram Business Account Verified:', verifyData);
    if (imageUrl && caption) {
      console.log('ℹ️  Ready to publish via POST /media -> POST /media_publish in n8n.');
    }
  } else {
    console.log(
      '⏭️  Skipped Meta Graph API verification: META_IG_USER_ID / META_GRAPH_ACCESS_TOKEN not configured.'
    );
  }
}

main().catch((err) => {
  console.error('❌ n8n verification failed:', err.message);
  process.exit(1);
});
