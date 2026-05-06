import os
import asyncio
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
from dotenv import load_dotenv
from apify_client import ApifyClient

load_dotenv()

app = FastAPI(title="Price Auditor Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["chrome-extension://*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

APIFY_TOKEN = os.getenv("APIFY_TOKEN")
client = ApifyClient(APIFY_TOKEN) if APIFY_TOKEN else None

CURRENCY_RATES = {
    "USD": 1.0,
    "EUR": 0.92,
    "GBP": 0.79,
    "JPY": 149.5,
    "BRL": 4.97,
    "INR": 83.12,
}

class AuditRequest(BaseModel):
    target_url: str
    current_price: float
    currency: str = "USD"

class ScrapingResult(BaseModel):
    proxy_country: str
    device: str
    price: float
    currency: str
    normalized_price_usd: float

class AuditResponse(BaseModel):
    target_url: str
    user_price_usd: float
    global_min_price: float
    global_max_price: float
    discrimination_delta: float
    results: list[ScrapingResult]
    risk_level: str

def convert_to_usd(price: float, currency: str) -> float:
    rate = CURRENCY_RATES.get(currency.upper(), 1.0)
    return price / rate

def calculate_discrimination_delta(user_price: float, global_min: float) -> float:
    if user_price == 0:
        return 0.0
    return (user_price - global_min) / user_price

def assess_risk_level(delta: float) -> str:
    if delta < 0.05:
        return "LOW"
    elif delta < 0.15:
        return "MEDIUM"
    else:
        return "HIGH"

async def scrape_with_apify(target_url: str, proxy_country: str, device: str) -> dict:
    """
    Trigger Apify Actor with specified proxy and device.
    In production, this would call the actual Apify Actor.
    For now, it returns mock data.
    """
    if not client:
        return {
            "price": 0.0,
            "currency": "USD",
            "proxy_country": proxy_country,
            "device": device,
        }

    try:
        actor_input = {
            "targetUrl": target_url,
            "proxyCountry": proxy_country,
            "userAgent": device,
        }

        run = client.actor("your_username/price_auditor_actor").call(actor_input)

        dataset = client.dataset(run["defaultDatasetId"])
        items = dataset.list_items()

        if items.get("items"):
            return items["items"][0]

        return {"price": 0.0, "currency": "USD"}
    except Exception as e:
        print(f"Apify error: {e}")
        return {"price": 0.0, "currency": "USD"}

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.post("/audit", response_model=AuditResponse)
async def audit_price(request: AuditRequest):
    """
    Main audit endpoint: scrapes price from multiple locations
    and calculates price discrimination delta.
    """
    try:
        user_price_usd = convert_to_usd(request.current_price, request.currency)

        agents = [
            ("Brazil", "Android"),
            ("Japan", "iPhone"),
            ("Germany", "Chrome"),
        ]

        results = []

        tasks = [
            scrape_with_apify(request.target_url, country, device)
            for country, device in agents
        ]

        responses = await asyncio.gather(*[asyncio.create_task(asyncio.to_thread(task)) for task in tasks])

        for (country, device), response in zip(agents, responses):
            response["proxy_country"] = country
            response["device"] = device

            normalized_price = convert_to_usd(
                response.get("price", 0.0),
                response.get("currency", "USD")
            )

            results.append(ScrapingResult(
                proxy_country=country,
                device=device,
                price=response.get("price", 0.0),
                currency=response.get("currency", "USD"),
                normalized_price_usd=normalized_price,
            ))

        prices = [r.normalized_price_usd for r in results if r.normalized_price_usd > 0]
        global_min = min(prices) if prices else user_price_usd
        global_max = max(prices) if prices else user_price_usd

        discrimination_delta = calculate_discrimination_delta(user_price_usd, global_min)
        risk_level = assess_risk_level(discrimination_delta)

        return AuditResponse(
            target_url=request.target_url,
            user_price_usd=user_price_usd,
            global_min_price=global_min,
            global_max_price=global_max,
            discrimination_delta=discrimination_delta,
            results=results,
            risk_level=risk_level,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/currency-rates")
async def get_currency_rates():
    return CURRENCY_RATES

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
