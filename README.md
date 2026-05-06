# Price Auditor 🎯

A full-stack Chrome Extension that detects price discrimination by scraping URLs using multiple residential proxies and user agents.

## 📋 Project Structure

```
price-auditor/
├── backend/              # FastAPI backend
│   ├── main.py          # Core audit logic
│   ├── requirements.txt  # Python dependencies
│   └── .env.example      # Environment variables template
├── extension/           # Chrome Extension (Manifest V3)
│   ├── src/
│   │   ├── App.tsx      # Main React component
│   │   ├── components/
│   │   │   └── SidePanel.tsx  # Side panel UI
│   │   ├── background.ts      # Service worker
│   │   └── sidepanel.html     # HTML entry point
│   ├── manifest.json    # Chrome extension manifest
│   ├── package.json     # Node dependencies
│   ├── vite.config.ts   # Vite configuration
│   └── tailwind.config.js
├── shared/              # Shared TypeScript schemas
│   └── schemas.ts       # API interfaces
├── scripts/             # Apify actor scripts
│   └── apify_actor.js   # Playwright crawler blueprint
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- Chrome/Chromium browser
- Apify account (for scraping)

### Backend Setup

1. **Install Python dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env and add your APIFY_TOKEN
   ```

3. **Run the server**
   ```bash
   python main.py
   ```
   The backend will be available at `http://127.0.0.1:8000`

### Extension Setup

1. **Install Node dependencies**
   ```bash
   cd extension
   npm install
   ```

2. **Build the extension**
   ```bash
   npm run build
   ```

3. **Load in Chrome**
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `extension/dist` directory

## 📊 How It Works

### Phase 1: Price Audit Request
User enters their current price and selects a currency in the side panel.

### Phase 2: Multi-Region Scraping
The backend triggers the Apify Actor to scrape the same URL from 3 locations:
- **Brazil** (Android device)
- **Japan** (iPhone device)
- **Germany** (Windows/Chrome device)

Each request uses a unique residential proxy and user agent to bypass geo-blocking.

### Phase 3: Data Analysis
The backend:
1. Normalizes all prices to USD using real-time currency conversion
2. Calculates the global minimum price
3. Computes the **Discrimination Delta**: `(UserPrice - GlobalMin) / UserPrice`
4. Assesses risk level based on delta percentage

### Phase 4: Results Dashboard
The extension displays:
- User's normalized price
- Global min/max prices
- Discrimination delta percentage
- Risk level indicator (LOW/MEDIUM/HIGH)
- Regional price breakdown

## 🔧 API Endpoints

### POST /audit
```json
{
  "target_url": "https://example.com/product",
  "current_price": 99.99,
  "currency": "USD"
}
```

Response:
```json
{
  "target_url": "https://example.com/product",
  "user_price_usd": 99.99,
  "global_min_price": 79.99,
  "global_max_price": 129.99,
  "discrimination_delta": 0.25,
  "risk_level": "HIGH",
  "results": [
    {
      "proxy_country": "Brazil",
      "device": "Android",
      "price": 399.99,
      "currency": "BRL",
      "normalized_price_usd": 79.99
    },
    ...
  ]
}
```

### GET /health
Returns server status.

### GET /currency-rates
Returns current currency conversion rates.

## 🎯 Risk Levels

| Delta | Risk Level | Interpretation |
|-------|-----------|-----------------|
| < 5% | LOW | Fair pricing |
| 5-15% | MEDIUM | Potential discrimination |
| > 15% | HIGH | Likely price discrimination |

## 🔐 Security Features

- CORS configured for extension communication
- Residential proxies prevent IP-based detection
- User agent rotation bypasses device fingerprinting
- Session pool management for realistic browsing patterns
- FingerprintGenerator for anti-bot evasion

## 📝 Configuration

### Backend Environment Variables
```bash
APIFY_TOKEN=your_token_here
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
```

### Apify Actor Configuration
The actor uses:
- PlaywrightCrawler for browser automation
- SessionPool for session management
- Residential proxies from Apify
- Custom FingerprintGenerator for anti-detection

## 🚦 Development

### Run backend in development
```bash
cd backend
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### Run extension in development
```bash
cd extension
npm run dev
```

## 🧪 Testing

1. Navigate to a product page with pricing
2. Open the Price Auditor side panel
3. Enter your current price and currency
4. Click "Scan for Discrimination"
5. Monitor real-time status updates
6. Review the Truth Dashboard

## 📦 Deployment

### Backend (Production)
```bash
cd backend
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 main:app
```

### Extension (Chrome Web Store)
1. Prepare manifest v3 compliant package
2. Create developer account on Chrome Web Store
3. Upload extension and wait for review
4. Publish once approved

## 🐛 Troubleshooting

**Backend not connecting:**
- Ensure FastAPI server is running on `127.0.0.1:8000`
- Check CORS configuration in `main.py`
- Verify firewall allows localhost connections

**Apify actor failing:**
- Verify APIFY_TOKEN is valid
- Check actor name in main.py
- Ensure actor is published and public

**Extension not loading:**
- Clear extension cache
- Rebuild with `npm run build`
- Check manifest.json for syntax errors

## 📚 Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Apify SDK](https://sdk.apify.com/)
- [React Documentation](https://react.dev/)

## ⚖️ Legal Notice

Price Auditor is intended for personal research and consumer protection. Always comply with:
- Website terms of service
- Local laws regarding web scraping
- Apify's acceptable use policy

## 📄 License

MIT License - See LICENSE file for details

## 👤 Author

Built with ❤️ for consumer protection