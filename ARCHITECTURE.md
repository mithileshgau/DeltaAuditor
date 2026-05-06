# Price Auditor Architecture

## System Overview

Price Auditor is a distributed system that combines a Chrome Extension frontend with a FastAPI backend and Apify scraping integration.

```
┌─────────────────────────────────────────────────────────────┐
│                   Chrome Browser                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Price Auditor Extension (Content)            │   │
│  │  ┌──────────────────────────────────────────────┐    │   │
│  │  │     SidePanel.tsx (React UI)                 │    │   │
│  │  │ - URL detection                              │    │   │
│  │  │ - Price input form                           │    │   │
│  │  │ - Real-time status feed                      │    │   │
│  │  │ - Results dashboard                          │    │   │
│  │  └──────────────────────────────────────────────┘    │   │
│  │                      ↓                                │   │
│  │            chrome.runtime.sendMessage()               │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
         ↓ HTTP (fetch)
┌─────────────────────────────────────────────────────────────┐
│                   FastAPI Backend                            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Main Server (main.py)                        │    │
│  │  ┌────────────────────────────────────────────────┐  │    │
│  │  │  POST /audit Endpoint                         │  │    │
│  │  │  - Currency conversion                        │  │    │
│  │  │  - Request 3 parallel Apify tasks            │  │    │
│  │  │  - Aggregate results                         │  │    │
│  │  │  - Calculate discrimination delta            │  │    │
│  │  └────────────────────────────────────────────────┘  │    │
│  └──────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
         ↓ Apify Client SDK
┌─────────────────────────────────────────────────────────────┐
│                    Apify Platform                            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Price Auditor Actor (apify_actor.js)        │    │
│  │  Uses:                                               │    │
│  │  - PlaywrightCrawler for browser automation        │    │
│  │  - SessionPool for session management              │    │
│  │  - Residential Proxies (Brazil, Japan, Germany)   │    │
│  │  - FingerprintGenerator for anti-detection        │    │
│  │                                                     │    │
│  │  Returns: { price, currency, proxy_country, ... } │    │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Component Architecture

### Frontend (Chrome Extension)

**Manifest V3 Components:**
- **service_worker** (background.ts): Handles extension lifecycle, side panel management
- **side_panel** (SidePanel.tsx): Main UI rendered in side panel
- **action**: Triggers side panel on icon click

**React Components:**
- `App.tsx`: Main component orchestrating state and API calls
- `SidePanel.tsx`: Price input form and results display
- `index.tsx`: React bootstrap and entry point

**Key Features:**
- Automatic URL detection from active tab
- Real-time status message streaming
- Risk level color coding (green/yellow/red)
- Responsive layout using Tailwind CSS

### Backend (FastAPI)

**Core Modules:**
- `main.py`: FastAPI application with endpoints and business logic

**Key Endpoints:**
```
POST /audit              → Triggers scraping and analysis
GET /health              → Server health check
GET /currency-rates      → Current exchange rates
```

**Business Logic:**
1. **Currency Conversion**: Normalize all prices to USD using configurable rates
2. **Parallel Scraping**: Launch 3 concurrent Apify tasks (Brazil, Japan, Germany)
3. **Delta Calculation**: `(UserPrice - GlobalMin) / UserPrice`
4. **Risk Assessment**: Categorize as LOW/MEDIUM/HIGH

### Apify Actor

**Purpose**: Scrape product prices from arbitrary websites

**Capabilities:**
- **Multi-proxy Support**: Brazil, Japan, Germany residential proxies
- **Device Spoofing**: Android, iPhone, Windows user agents
- **Anti-bot Evasion**: Session management, fingerprint generation
- **Robust Parsing**: Flexible CSS selector and regex-based price extraction

**Key Libraries:**
- `apify` - Actor framework
- `playwright` - Browser automation
- `@apify/fingerprint-generator` - Anti-detection

## Data Flow

### Request Flow (User to Results)

1. **User Action**
   - User enters price in side panel
   - Clicks "Scan for Discrimination" button

2. **Frontend Processing**
   - Extracts current tab URL
   - Sends `AuditRequest` to backend

3. **Backend Processing**
   - Validates input (URL, price, currency)
   - Converts user price to USD
   - Launches 3 parallel Apify tasks via SDK

4. **Apify Scraping**
   - Each actor instance receives:
     - Target URL
     - Proxy country (Brazil/Japan/Germany)
     - Device type (Android/iPhone/Chrome)
   - Performs Playwright-based scraping
   - Extracts price and currency
   - Returns result to Apify dataset

5. **Backend Analysis**
   - Collects all 3 results
   - Normalizes prices to USD
   - Calculates global min/max
   - Computes discrimination delta
   - Determines risk level

6. **Frontend Display**
   - Status messages appear in real-time
   - Final results populate "Truth Dashboard"
   - User sees discrimination indicator

## Data Structures

### API Request/Response

**AuditRequest:**
```typescript
{
  target_url: string;
  current_price: number;
  currency: string;
}
```

**AuditResponse:**
```typescript
{
  target_url: string;
  user_price_usd: number;
  global_min_price: number;
  global_max_price: number;
  discrimination_delta: number;
  results: ScrapingResult[];
  risk_level: "LOW" | "MEDIUM" | "HIGH";
}
```

**ScrapingResult:**
```typescript
{
  proxy_country: string;
  device: string;
  price: number;
  currency: string;
  normalized_price_usd: number;
}
```

## Security Considerations

### Frontend Security
- Content Security Policy in manifest.json
- No direct XSS vectors (React auto-escapes)
- Limited host permissions to localhost backend

### Backend Security
- CORS configured for extension:// origins only
- Input validation via Pydantic
- No authentication (local-only by default)

### Scraping Security
- Residential proxies prevent IP-based blocking
- User agent rotation bypasses device fingerprinting
- Session pooling simulates realistic user behavior
- Rate limiting via Apify (configurable)

### Data Privacy
- No tracking/analytics
- Prices cached locally in browser
- Backend doesn't store audit history (stateless)
- User data never persisted

## Scalability

### Current Architecture (Development)
- Single FastAPI instance
- Synchronous Apify task handling
- In-memory request queuing

### Production Scaling
```
Load Balancer
    ↓
Kubernetes Pods (FastAPI)
    ↓ (with rate limiting)
Apify Actor (auto-scaled)
```

**Improvements:**
- Redis for request caching
- Celery for async task distribution
- PostgreSQL for audit logging (optional)
- CDN for static extension files

## Configuration Management

### Environment Variables
```bash
APIFY_TOKEN          # Apify API token
BACKEND_HOST         # FastAPI host (default: 127.0.0.1)
BACKEND_PORT         # FastAPI port (default: 8000)
```

### Extension Configuration
- Manifest.json: Permissions, host patterns
- vite.config.ts: Build settings, output structure
- tailwind.config.js: Custom color scheme for risk levels

### Apify Configuration
- Actor input schema: `{ targetUrl, proxyCountry, userAgent }`
- Dataset output format: JSON with price, currency, metadata
- Task timeout: 30 seconds per URL

## Deployment Architecture

### Development
```
Local Machine:
├── backend/ → python main.py (port 8000)
├── extension/ → npm run dev or npm run build
└── Load unpacked to Chrome
```

### Production (Backend)
```
Docker Container:
├── FastAPI served by Gunicorn
├── Exposed on port 8000
├── Environment variables injected
└── Health checks via /health endpoint
```

### Production (Extension)
```
Chrome Web Store:
├── Manifest V3 compliant
├── Build artifacts optimized
├── Backend URL configurable
└── Auto-updates enabled
```

## Testing Strategy

### Unit Tests (Backend)
- Currency conversion accuracy
- Delta calculation correctness
- Risk level assessment

### Integration Tests
- Backend → Apify communication
- Extension → Backend API calls
- Error handling and edge cases

### E2E Tests
- Full user flow from click to results
- Multi-region price comparison
- Risk level indicators

## Future Enhancements

1. **Historical Tracking**: Store audit results in database
2. **Machine Learning**: Predict discrimination based on patterns
3. **Community Reports**: Crowdsourced price data
4. **Chrome Sync**: Store bookmarked products across devices
5. **Advanced Analytics**: Dashboard with trends and statistics
6. **API Public Access**: Allow third-party integrations
