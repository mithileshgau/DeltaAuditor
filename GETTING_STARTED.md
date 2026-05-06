# Getting Started with Price Auditor

## ⚡ 5-Minute Quick Start

### Step 1: Clone & Setup (2 minutes)
```bash
# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -File setup.ps1

# macOS/Linux (Bash)
bash setup.sh
```

### Step 2: Configure (1 minute)
Update your `.env` file with your Apify token:
```bash
APIFY_TOKEN=apify_api_YOUR_TOKEN_HERE
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
```

Get your free token at: https://apify.com/

### Step 3: Start Backend (1 minute)
```bash
cd backend
python main.py
# Server runs at http://127.0.0.1:8000
```

### Step 4: Load Extension (1 minute)
```bash
cd extension
npm run build

# Then in Chrome:
# 1. Open chrome://extensions/
# 2. Toggle "Developer mode" (top-right)
# 3. Click "Load unpacked"
# 4. Select the extension/dist folder
```

**Done!** 🎉

---

## 🎮 Testing the Extension

1. **Navigate to a product page**
   - Amazon, eBay, or any e-commerce site with prices

2. **Open the Side Panel**
   - Click Price Auditor icon in Chrome toolbar
   - Side panel opens on the right

3. **Enter Your Price**
   - Type the price you see on the page
   - Select the currency (USD, EUR, GBP, JPY, BRL, INR)
   - Click "Scan for Discrimination"

4. **Monitor Status Updates**
   - "Agent 1: Spoofing Tokyo..."
   - "Agent 2: Bypassing Anti-Bot..."
   - "Agent 3: Rotating Residential Proxy..."

5. **Review Results**
   - See prices from Brazil, Japan, Germany
   - Check your price vs global minimum
   - Review discrimination delta percentage
   - Risk level indicator (green/yellow/red)

---

## 📂 Project Structure at a Glance

```
Price Auditor
├── Backend          → FastAPI server (port 8000)
├── Extension        → Chrome extension (Manifest V3)
├── Shared           → TypeScript type definitions
├── Scripts          → Apify actor blueprint
└── Documentation    → Complete guides
```

**Key Files:**
- `backend/main.py` - API endpoints and business logic
- `extension/src/App.tsx` - Main React component
- `extension/src/components/SidePanel.tsx` - UI
- `scripts/apify_actor.js` - Scraper blueprint

---

## 🔧 Development Workflow

### Editing Backend Code

1. Make changes to `backend/main.py`
2. Backend auto-reloads (--reload flag)
3. Test in browser at http://127.0.0.1:8000/docs

```bash
# Run with auto-reload
cd backend
python -m uvicorn main:app --reload
```

### Editing Extension Code

1. Make changes in `extension/src/`
2. Rebuild extension: `npm run build`
3. Refresh extension in Chrome (Extensions page)

```bash
# Watch and rebuild
cd extension
npm run build
# Reload in Chrome to see changes
```

### Full Integration Testing

```bash
# Terminal 1: Backend
cd backend && python main.py

# Terminal 2: Extension Build
cd extension && npm run build
# Load in Chrome after building
```

---

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check if port 8000 is in use
netstat -ano | findstr :8000  # Windows
lsof -i :8000                  # macOS/Linux

# If in use, kill the process or change port in main.py
```

### Extension won't load
```bash
# Rebuild from scratch
rm -rf extension/node_modules extension/dist
cd extension
npm install
npm run build
# Reload in Chrome
```

### Backend connection error
```bash
# Verify backend is running
curl http://127.0.0.1:8000/health
# Should return: {"status":"ok"}

# Check APIFY_TOKEN
echo $APIFY_TOKEN  # Should not be empty
```

### Apify actor failing
1. Verify APIFY_TOKEN is correct in .env
2. Check actor exists and is published on Apify.com
3. Update actor ID in `backend/main.py` if needed

---

## 📊 Understanding Results

### Discrimination Delta
```
Delta = (Your Price - Global Minimum) / Your Price

Example:
- Your price: $100
- Global min: $80
- Delta = (100 - 80) / 100 = 0.20 = 20%
- Risk Level: HIGH ⚠️
```

### Risk Levels
| Delta | Level | Meaning |
|-------|-------|---------|
| < 5% | 🟢 LOW | Fair pricing |
| 5-15% | 🟡 MEDIUM | Potential discrimination |
| > 15% | 🔴 HIGH | Likely discrimination |

### Regional Prices
Shows normalized prices in USD from:
- 🇧🇷 **Brazil** (Android with Brazilian proxy)
- 🇯🇵 **Japan** (iPhone with Japanese proxy)
- 🇩🇪 **Germany** (Chrome with German proxy)

---

## 🔐 Security Notes

✅ **What's Secure:**
- Residential proxies prevent IP detection
- User agent rotation bypasses device fingerprinting
- Session pooling simulates real users
- CORS restricted to Chrome extension
- No data persistence or tracking

⚠️ **Best Practices:**
- Keep APIFY_TOKEN in .env (never commit it)
- Check website terms of service before scraping
- Respect rate limits (Apify handles this)
- Use for personal research only

---

## 🚀 Next Steps

### Immediate (Right After Setup)
1. ✅ Test on 3-5 different products
2. ✅ Verify backend API is responding
3. ✅ Check status messages appear
4. ✅ Confirm risk level calculation

### Short Term (This Week)
1. 📍 Test on different e-commerce sites
2. 🐛 Report any issues or edge cases
3. 📈 Gather feedback on accuracy
4. 🔄 Iterate on price extraction logic

### Medium Term (This Month)
1. 🗄️ Add database to store results
2. 📊 Create analytics dashboard
3. 🧪 Write automated tests
4. 📱 Mobile app version

### Long Term (Preparation for Release)
1. 🎨 Polish UI/UX based on feedback
2. ✔️ Complete security audit
3. 📄 Prepare Chrome Web Store submission
4. 🌍 Localize for other regions

---

## 📚 Full Documentation

For more detailed information:
- **README.md** - Project overview and features
- **ARCHITECTURE.md** - System design and technical details
- **DEVELOPMENT.md** - In-depth developer guide
- **PROJECT_SUMMARY.md** - Complete file inventory

---

## 🆘 Getting Help

1. **Check the docs**
   - DEVELOPMENT.md has a troubleshooting section
   - ARCHITECTURE.md explains the system design

2. **Review browser console**
   - Extension errors show in DevTools (F12)
   - Open DevTools → Console tab

3. **Check backend logs**
   - Backend prints errors in terminal
   - Check for HTTP 5xx errors

4. **Test individually**
   - Test backend API: http://127.0.0.1:8000/docs
   - Check extension in isolation
   - Verify Apify token works

---

## ✨ Tips for Best Results

### For Accurate Results
- Test on pages with clear, visible prices
- Use standard price formats ($99.99, €50,00, etc.)
- Avoid flash sales (prices may vary rapidly)
- Check multiple products for patterns

### For Better Anti-Bot Evasion
- Increase session timeout in apify_actor.js
- Add random delays between requests
- Use more residential proxy locations
- Rotate user agents more frequently

### For Development
- Use `http://127.0.0.1:8000/docs` for API testing
- React DevTools browser extension helps with debugging
- Check Network tab for API request/response
- Use console.log() liberally during development

---

## 🎯 Common Use Cases

### Finding Price Discrimination
```
1. Find product on e-commerce site
2. Note your price
3. Run Price Auditor scan
4. Compare to global prices
5. Report discrimination if found
```

### Researching Pricing Patterns
```
1. Scan same product on different devices
2. Note price variations
3. Identify regional patterns
4. Export results for analysis
```

### Consumer Advocacy
```
1. Document price discrimination
2. Save screenshots and results
3. Contact consumer protection agencies
4. Share findings with communities
```

---

## ✅ Verification Checklist

After setup, verify:
- [ ] Backend runs at http://127.0.0.1:8000
- [ ] `GET /health` returns `{"status":"ok"}`
- [ ] Extension loads in Chrome without errors
- [ ] Extension icon appears in toolbar
- [ ] Side panel opens when icon is clicked
- [ ] URL is auto-detected on product pages
- [ ] Price input accepts decimal numbers
- [ ] Status messages appear during scan
- [ ] Results display in Truth Dashboard
- [ ] Risk level color changes correctly

---

## 💡 Pro Tips

1. **Fast Testing**: Use Amazon for testing (reliable prices)
2. **Debug Mode**: Add `import logging; logging.basicConfig(level=logging.DEBUG)` to main.py
3. **API Testing**: Use Swagger UI at `/docs` for interactive testing
4. **Extension Debugging**: Right-click extension → Inspect to debug
5. **Browser DevTools**: Use Network tab to see all API calls

---

## 🎉 You're Ready!

Everything is set up. Now:
1. Start the backend
2. Load the extension
3. Test it out
4. Report back with feedback

**Happy price auditing!** 🕵️‍♀️💰

---

*For detailed technical information, see ARCHITECTURE.md and DEVELOPMENT.md*
