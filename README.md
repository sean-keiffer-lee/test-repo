# Finance Tracker — Receipt Scanner Prototype

Electron desktop app that scans receipts via camera or file upload, extracts items using OCR (Tesseract.js), and logs expenses locally.

## Features

- 📷 Camera capture or file upload for receipt images
- 🔍 Local OCR via Tesseract.js (no API keys needed)
- ✏️ Edit parsed items before saving
- 💾 Local JSON storage (persists in user data folder)
- 💰 Running total of all expenses

## Setup

```bash
cd finance-tracker
npm install
npm start
```

## How It Works

1. Take a photo of a receipt (camera) or select an image file
2. Click "Scan Receipt" — Tesseract.js performs OCR locally
3. The parser extracts line items with prices
4. Edit/add/remove items as needed
5. Save the expense — it's stored locally as JSON

## Tech Stack

- **Electron** — Desktop shell
- **Tesseract.js** — Client-side OCR engine
- **JSON file** — Local persistence (stored in app userData)

## Limitations (Prototype)

- OCR accuracy depends on receipt quality/lighting
- Price parsing uses simple regex — may miss some formats
- No categories or budgeting yet
- No export/sync functionality
- Camera requires HTTPS or localhost (Electron handles this)
