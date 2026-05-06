# Development Guide

## Getting Started

### Initial Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd DeltaAuditor
   ```

2. **Run setup script**
   - **Windows:** `powershell -ExecutionPolicy Bypass -File setup.ps1`
   - **macOS/Linux:** `bash setup.sh`

3. **Configure environment**
   ```bash
   # Update .env with your APIFY_TOKEN
   cat > .env << EOF
   APIFY_TOKEN=your_token_here
   BACKEND_HOST=127.0.0.1
   BACKEND_PORT=8000
   EOF
   ```

4. **Verify setup**
   ```bash
   # Backend
   cd backend
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   
   # Extension
   cd ../extension
   npm install
   ```

## Development Workflow

### Backend Development

#### Running the server
```bash
cd backend
source venv/bin/activate  # Windows: venv\Scripts\activate
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Server will be available at: `http://127.0.0.1:8000`

#### API Documentation
- Interactive docs: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

#### Making changes
- Edit `backend/main.py` for API logic
- Changes auto-reload with `--reload` flag
- Test endpoints with included Swagger UI

#### Testing an endpoint
```bash
curl -X POST http://127.0.0.1:8000/audit \
  -H "Content-Type: application/json" \
  -d '{
    "target_url": "https://example.com/product",
    "current_price": 99.99,
    "currency": "USD"
  }'
```

### Extension Development

#### Building for development
```bash
cd extension
npm run build
```

Output will be in `extension/dist/`

#### Loading in Chrome
1. Open `chrome://extensions/`
2. Toggle "Developer mode" (top-right)
3. Click "Load unpacked"
4. Select `extension/dist/` folder
5. Extension appears in toolbar

#### Making changes
1. Edit files in `extension/src/`
2. Rebuild: `npm run build`
3. Click refresh icon on extension card in Chrome
4. Open extension to test changes

#### Debugging
1. Click extension name in Chrome → "Service Worker"
2. Use Chrome DevTools console for errors
3. Click "inspect.html" to debug side panel UI

### Full Integration Testing

#### Terminal 1: Backend
```bash
cd backend
source venv/bin/activate
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

#### Terminal 2: Build & Test Extension
```bash
cd extension
npm run build
# Load unpacked in Chrome
```

#### Testing in Chrome
1. Navigate to a product page (e.g., Amazon)
2. Click Price Auditor icon
3. Enter a price and currency
4. Click "Scan for Discrimination"
5. Monitor status feed and results

## Project Structure Deep Dive

### Backend Files

```
backend/
├── main.py              # FastAPI app, endpoints, business logic
├── requirements.txt     # Python dependencies
├── .env.example         # Environment template
└── venv/               # Virtual environment (created by setup)
```

**Key classes/functions in main.py:**
- `AuditRequest`: Pydantic model for input validation
- `AuditResponse`: Pydantic model for response structure
- `ScrapingResult`: Individual scraping result
- `audit_price()`: Main endpoint handler
- `scrape_with_apify()`: Apify integration
- `convert_to_usd()`: Currency conversion
- `calculate_discrimination_delta()`: Risk calculation

### Extension Files

```
extension/
├── src/
│   ├── App.tsx              # Main React component
│   ├── index.tsx            # React entry point
│   ├── index.css            # Tailwind styles
│   ├── sidepanel.html       # HTML container
│   ├── background.ts        # Service worker
│   └── components/
│       └── SidePanel.tsx    # UI component
├── manifest.json            # Extension metadata
├── package.json             # Node dependencies
├── vite.config.ts           # Build configuration
├── tsconfig.json            # TypeScript config
└── tailwind.config.js       # Tailwind theming
```

**Key React components:**
- `App`: Manages state, URL detection, API calls
- `SidePanel`: Renders UI and handles user input

### Shared Files

```
shared/
└── schemas.ts           # TypeScript interfaces for API
```

Use these types in both backend and frontend for consistency.

### Apify Integration

```
scripts/
└── apify_actor.js       # Actor blueprint
```

This file shows the structure of the Apify Actor. To deploy:
1. Create new actor on Apify.com
2. Copy `apify_actor.js` code
3. Deploy and note the actor ID
4. Update `main.py` with your actor ID

## Code Style & Conventions

### Python (Backend)
- Follow PEP 8
- Use type hints
- Docstrings for public functions
- 100-char line limit recommended

Example:
```python
def convert_to_usd(price: float, currency: str) -> float:
    """Convert price to USD using current rates."""
    rate = CURRENCY_RATES.get(currency.upper(), 1.0)
    return price / rate
```

### TypeScript/React (Extension)
- Use functional components
- Hooks for state management
- Type everything with TypeScript
- Props validation with interfaces

Example:
```typescript
interface SidePanelProps {
  currentUrl: string;
  isScanning: boolean;
  onScan: (price: number, currency: string) => void;
}

export default function SidePanel({ currentUrl, isScanning, onScan }: SidePanelProps) {
  // Component code
}
```

## Common Tasks

### Adding a new API endpoint

1. **Add Pydantic model** (input/output)
   ```python
   class NewRequest(BaseModel):
       field1: str
       field2: int
   ```

2. **Add endpoint function**
   ```python
   @app.post("/new-endpoint")
   async def new_endpoint(request: NewRequest):
       # Implementation
       return {"result": "data"}
   ```

3. **Test with curl**
   ```bash
   curl -X POST http://127.0.0.1:8000/new-endpoint \
     -H "Content-Type: application/json" \
     -d '{"field1": "value", "field2": 42}'
   ```

### Adding a new UI component

1. **Create component file**
   ```typescript
   // extension/src/components/NewComponent.tsx
   export default function NewComponent() {
     return <div>Component</div>;
   }
   ```

2. **Import in App.tsx**
   ```typescript
   import NewComponent from './components/NewComponent';
   ```

3. **Use in render**
   ```typescript
   <NewComponent />
   ```

### Updating currency rates

Edit `CURRENCY_RATES` dictionary in `backend/main.py`:
```python
CURRENCY_RATES = {
    "USD": 1.0,
    "EUR": 0.95,  # Update this
    # ...
}
```

### Changing risk level thresholds

Edit `assess_risk_level()` function in `backend/main.py`:
```python
def assess_risk_level(delta: float) -> str:
    if delta < 0.10:  # Change threshold
        return "LOW"
    # ...
```

## Troubleshooting

### Extension not loading
```bash
# Rebuild from scratch
rm -rf extension/dist extension/node_modules
cd extension
npm install
npm run build
# Reload in Chrome (Extensions page)
```

### Backend connection error
```bash
# Check if server is running
curl http://127.0.0.1:8000/health

# Check CORS headers
curl -v http://127.0.0.1:8000/health

# Ensure firewall allows localhost:8000
```

### Python dependencies failing
```bash
# Recreate virtual environment
rm -rf backend/venv
python -m venv backend/venv
source backend/venv/bin/activate
pip install -r backend/requirements.txt
```

### Apify actor failing
```bash
# Check APIFY_TOKEN in .env
echo $APIFY_TOKEN

# Test token
curl https://api.apify.com/v2/acts \
  -H "Authorization: Bearer $APIFY_TOKEN"

# Check actor exists and is published
```

### CORS errors in console
1. Verify manifest.json has correct host_permissions
2. Check FastAPI CORS middleware is configured
3. Ensure backend is running on localhost:8000

## Git Workflow

### Creating a feature branch
```bash
git checkout -b feature/description
# Make changes
git add .
git commit -m "Add feature: description"
git push -u origin feature/description
```

### Before committing
1. Rebuild extension: `cd extension && npm run build`
2. Test backend endpoints
3. Test extension flow end-to-end
4. Check for console errors

### Commit message format
```
feat: add new functionality
fix: resolve issue with XYZ
docs: update README
refactor: improve code structure
test: add test for feature
```

## Performance Optimization

### Backend
- Cache currency rates (reduce API calls)
- Batch Apify requests with asyncio
- Add request timeout limits
- Monitor response times

### Extension
- Lazy load components
- Memoize expensive calculations
- Minimize re-renders with React.memo
- Optimize Tailwind bundle size

### Apify Actor
- Cache page selectors
- Timeout long-running operations
- Batch multiple URLs per session
- Use residential proxy rotation

## Security Checklist

- [ ] No hardcoded secrets in code
- [ ] API validates all inputs
- [ ] CORS configured for extension only
- [ ] Error messages don't leak internals
- [ ] Dependencies are up-to-date
- [ ] Environment variables documented
- [ ] No direct eval() or innerHTML usage
- [ ] Manifest.json has minimal permissions

## Resources

- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [Chrome Extensions Docs](https://developer.chrome.com/docs/extensions/)
- [React Documentation](https://react.dev/)
- [Apify SDK](https://sdk.apify.com/)
- [Playwright Docs](https://playwright.dev/)
- [Tailwind CSS](https://tailwindcss.com/)

## Getting Help

1. Check existing issues on GitHub
2. Review ARCHITECTURE.md for system overview
3. Check extension console for errors (DevTools)
4. Check backend logs in terminal
5. Enable debug logging in main.py:
   ```python
   import logging
   logging.basicConfig(level=logging.DEBUG)
   ```

## Next Steps

After initial setup:
1. Test basic functionality
2. Deploy Apify actor
3. Add more data sources
4. Implement caching
5. Add analytics
6. Submit to Chrome Web Store
