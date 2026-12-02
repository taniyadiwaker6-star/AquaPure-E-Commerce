# AquaPure n8n AI Automation Workflow

Automates daily Instagram product marketing without manual intervention.

## Files
- `aquapure-daily-instagram-workflow.json` — Main 9-step daily AI-to-Instagram workflow (with Error Trigger & Google Sheets ErrorLogs).
- `aquapure-whatsapp-waha-bonus.json` — Bonus WAHA Docker WhatsApp Status daily publisher.
- `google-sheets-template.csv` — Import into a Google Sheet with two tabs: `Products` and `ErrorLogs` (columns: `timestamp, workflow, failed_node, error_message, execution_id`).

## 9-Step Architecture
1. **Schedule Trigger** — Runs daily at 09:00 AM (`Asia/Kolkata` timezone).
2. **Google Sheets (Read)** — Fetches the first product row where `status == pending`.
3. **AI Captions & Hashtags (Dual Branch)** — Uses **Groq Llama 3.3 70B + Llama 3.1 8B** when `GROQ_API_KEY` is set, or falls back to **Gemini 2.5 Flash** (`GEMINI_API_KEY`).
4. **Hugging Face Inference API (`FLUX.1-schnell`)** — Generates a photorealistic promotional product image (binary PNG).
5. **ImgBB Upload** — Uploads binary image and returns a public HTTPS URL (required by Meta Graph API).
6. **Meta Graph API (`v21.0`)** — Creates IG media container (`/{ig-user-id}/media`), waits 5s, and publishes (`/{ig-user-id}/media_publish`).
7. **Google Sheets (Update)** — Marks the row `published`, saving `published_at`, `ig_media_id`, `generated_image_url`, and `generated_caption`.
8. **Error Trigger + ErrorLogs Sheet** — Automatically retries transient HTTP failures (3x) and logs unrecoverable failures to `ErrorLogs`.

## Required Credentials (Free Tiers)
| Service | Env Variable in n8n | Where to Get |
|---|---|---|
| Google Sheets | OAuth2 Credential in n8n + `GOOGLE_SHEET_ID` | Google Cloud Console (Free) |
| Groq API or Gemini API | `GROQ_API_KEY` or `GEMINI_API_KEY` | https://console.groq.com or https://aistudio.google.com (Free Tier) |
| Hugging Face | `HUGGINGFACE_API_TOKEN` | https://huggingface.co/settings/tokens (Free Tier) |
| ImgBB | `IMGBB_API_KEY` | https://api.imgbb.com/ (Free API) |
| Meta Graph API | `META_IG_USER_ID`, `META_GRAPH_ACCESS_TOKEN` | Meta for Developers (IG Business Account linked to FB Page) |

## Setup Instructions
1. Run n8n locally via `npx n8n` (or Docker `docker run -it --rm -p 5678:5678 n8nio/n8n`).
2. Import `aquapure-daily-instagram-workflow.json`.
3. Connect your **Google Sheets OAuth2** credential on nodes `2`, `8`, and `9b`.
4. Set environment variables in n8n (`GOOGLE_SHEET_ID`, `GROQ_API_KEY` or `GEMINI_API_KEY`, `HUGGINGFACE_API_TOKEN`, `IMGBB_API_KEY`, `META_IG_USER_ID`, `META_GRAPH_ACCESS_TOKEN`).
5. Click **Test Workflow** to execute on the first `pending` row, then toggle **Active** for daily 09:00 AM IST runs.

## Bonus: WAHA WhatsApp Status via Docker
```bash
docker run -d --name waha -p 3000:3000 -e WAHA_API_KEY=your_waha_api_key devlikeapro/waha
```
Scan the QR code with a secondary WhatsApp number at `http://localhost:3000/dashboard`, then import `aquapure-whatsapp-waha-bonus.json`.
