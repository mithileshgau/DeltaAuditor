# GATA — Global Arbitrage Travel Architect

A full-stack web dashboard that detects flight and hotel price discrimination across regions, finds the cheapest booking location, and generates an AI-powered itinerary using Gemini.

## Project Structure

```
DeltaAuditor/
├── backend/              # FastAPI backend
│   ├── main.py           # Core scraping, pricing, and Gemini logic
│   ├── requirements.txt  # Python dependencies
│   └── .env              # Environment variables (not committed)
├── frontend/             # React + Vite dashboard
│   ├── src/
│   │   ├── App.tsx       # Main dashboard UI
│   │   ├── main.tsx      # Entry point
│   │   └── index.css     # Global styles
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── shared/               # Shared TypeScript schemas
│   └── schemas.ts        # API interfaces used by frontend and backend
└── scripts/              # Utility scripts
```

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Apify account (for scraping Google Flights & Hotels)
- Google Gemini API key (for AI itinerary generation)

### Backend

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file:
```
APIFY_TOKEN=your_apify_token
GEMINI_API_KEY=your_gemini_api_key
```

Run the server:
```bash
python main.py
```

Backend runs at `http://127.0.0.1:8000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Dashboard runs at `http://localhost:5173`.

## How It Works

### 1. Regional Flight Scraping
Queries Google Flights via Apify's `johnvc/Google-Flights-Data-Scraper-Flight-and-Price-Search` actor across 5+ regions (US, GB, BR, IN, TR, etc.) on both Desktop and Mobile. Prices are normalized to USD for comparison.

### 2. Regional Hotel Scraping
Queries Google Hotels via Apify's `johnvc/google-hotels-search-scraper` actor across US, Brazil, and India. Returns hotel name, price, and a direct booking link.

### 3. Arbitrage Detection
- Finds the cheapest flight region and computes savings vs. the user's home region
- Selects Budget / Mid / Luxury hotel tiers with the best regional price

### 4. AI Itinerary (Gemini)
Sends trip details, best flight, and hotel options to Gemini (`gemini-3.1-flash-lite-preview`) to generate a day-by-day itinerary with booking instructions.

### 5. Dashboard Results
- Savings banner with max arbitrage savings
- Flight audit table with regional prices and a **✈ Book** link per row
- Hotel cards with tier, price, discount %, and a **Book this hotel →** link
- Collapsible day-by-day itinerary (rendered markdown)
- Collapsible booking instructions (rendered markdown)

## API Endpoints

### `POST /plan-trip`
Main endpoint. Accepts origin, destination, dates, duration, travelers, and currency. Returns full trip analysis including flight audit, hotel options, and Gemini itinerary.

### `POST /audit`
Price discrimination audit for a specific URL. Returns regional price breakdown and risk level (LOW / MEDIUM / HIGH).

### `GET /health`
Server health check.

### `GET /currency-rates`
Returns USD conversion rates used for normalization.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `APIFY_TOKEN` | Apify API token for scraping actors |
| `GEMINI_API_KEY` | Google Gemini API key for itinerary generation |

## Development

```bash
# Backend with auto-reload
cd backend
uvicorn main:app --reload --host 127.0.0.1 --port 8000

# Frontend
cd frontend
npm run dev
```

## Troubleshooting

**Port 8000 already in use:**
```powershell
netstat -ano | findstr :8000   # find PID
taskkill /PID <pid> /F
```

**Apify actor errors:**
- Verify `APIFY_TOKEN` is set in `.env`
- Check actor names in `main.py` match your Apify account

**Gemini errors (429):**
- Check your Gemini API quota at Google AI Studio
- The app falls back to a static itinerary template if Gemini is unavailable

## Legal Notice

GATA is intended for personal research and consumer protection. Always comply with website terms of service, local laws regarding web scraping, and Apify's acceptable use policy.
