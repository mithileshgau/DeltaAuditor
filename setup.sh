#!/bin/bash

echo "🎯 Price Auditor Setup Script"
echo "=============================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo "Checking prerequisites..."
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.8+"
    exit 1
fi

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+"
    exit 1
fi

echo -e "${GREEN}✓${NC} Python 3 found: $(python3 --version)"
echo -e "${GREEN}✓${NC} Node.js found: $(node --version)"
echo ""

# Backend setup
echo -e "${YELLOW}Setting up Backend...${NC}"
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
echo -e "${GREEN}✓ Backend dependencies installed${NC}"
cd ..
echo ""

# Extension setup
echo -e "${YELLOW}Setting up Extension...${NC}"
cd extension
npm install
echo -e "${GREEN}✓ Extension dependencies installed${NC}"
cd ..
echo ""

# Configure environment
if [ ! -f .env ]; then
    cp .env.example .env 2>/dev/null || true
    echo -e "${YELLOW}⚠️  .env file created. Please update with your APIFY_TOKEN${NC}"
fi

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Update .env with your APIFY_TOKEN"
echo "2. Start backend: cd backend && python main.py"
echo "3. Build extension: cd extension && npm run build"
echo "4. Load extension in Chrome (chrome://extensions/)"
echo ""
