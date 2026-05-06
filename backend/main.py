import os
import asyncio
import random
from datetime import datetime, timedelta
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from apify_client import ApifyClient
from google import genai

load_dotenv()

app = FastAPI(title="Price Auditor Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

APIFY_TOKEN = os.getenv("APIFY_TOKEN")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
apify = ApifyClient(APIFY_TOKEN) if APIFY_TOKEN else None
gemini = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

# ── Lookup tables ──────────────────────────────────────────────────────────────

AIRPORT_TO_COUNTRY = {
    "JFK": "US", "LAX": "US", "ORD": "US", "DFW": "US", "SFO": "US", "MIA": "US",
    "LHR": "GB", "LGW": "GB", "MAN": "GB",
    "CDG": "FR", "ORY": "FR",
    "FRA": "DE", "MUC": "DE",
    "GRU": "BR", "GIG": "BR",
    "DEL": "IN", "BOM": "IN", "BLR": "IN",
    "IST": "TR", "SAW": "TR",
    "NRT": "JP", "HND": "JP",
    "DXB": "AE", "AUH": "AE",
    "SIN": "SG",
    "SYD": "AU", "MEL": "AU",
    "YYZ": "CA", "YVR": "CA",
    "AMS": "NL",
    "MAD": "ES", "BCN": "ES",
    "FCO": "IT", "MXP": "IT",
}

AIRPORT_TO_CITY = {
    "LHR": "London", "LGW": "London", "MAN": "Manchester",
    "CDG": "Paris", "ORY": "Paris",
    "FRA": "Frankfurt", "MUC": "Munich",
    "JFK": "New York", "LAX": "Los Angeles", "ORD": "Chicago",
    "NRT": "Tokyo", "HND": "Tokyo",
    "GRU": "Sao Paulo", "GIG": "Rio de Janeiro",
    "DEL": "Delhi", "BOM": "Mumbai", "BLR": "Bangalore",
    "IST": "Istanbul",
    "DXB": "Dubai",
    "SIN": "Singapore",
    "SYD": "Sydney", "MEL": "Melbourne",
    "YYZ": "Toronto",
    "AMS": "Amsterdam",
    "MAD": "Madrid", "BCN": "Barcelona",
    "FCO": "Rome", "MXP": "Milan",
}

COUNTRY_CURRENCY = {
    "US": "USD", "GB": "GBP", "FR": "EUR", "DE": "EUR", "BR": "BRL",
    "IN": "INR", "TR": "TRY", "JP": "JPY", "AE": "AED", "SG": "SGD",
    "AU": "AUD", "CA": "CAD", "NL": "EUR", "ES": "EUR", "IT": "EUR",
}

COUNTRY_GL = {
    "US": "us", "GB": "uk", "FR": "fr", "DE": "de", "BR": "br",
    "IN": "in", "TR": "tr", "JP": "jp", "AE": "ae", "SG": "sg",
    "AU": "au", "CA": "ca", "NL": "nl", "ES": "es", "IT": "it",
}

# Mid-market USD conversion rates
USD_RATES = {
    "USD": 1.0, "EUR": 0.92, "GBP": 0.79, "JPY": 149.5,
    "BRL": 4.97, "INR": 83.12, "TRY": 32.5, "AED": 3.67,
    "SGD": 1.35, "AUD": 1.55, "CAD": 1.36,
}

LOW_POS_COUNTRIES = ["BR", "TR", "IN"]

FLIGHT_ACTOR = "johnvc/Google-Flights-Data-Scraper-Flight-and-Price-Search"
HOTEL_ACTOR = "johnvc/google-hotels-search-scraper"


def to_usd(price: float, currency: str) -> float:
    return round(price / USD_RATES.get(currency.upper(), 1.0), 2)


# ── Pydantic models ────────────────────────────────────────────────────────────

class FlightParams(BaseModel):
    origin: str = None
    destination: str = None
    departDate: str = None
    returnDate: str = None
    passengers: int = 1
    cabinClass: str = "ECONOMY"

class AuditRequest(BaseModel):
    target_url: str
    current_price: float
    currency: str = "USD"
    flight_params: FlightParams = None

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

class TripRequest(BaseModel):
    origin: str
    destination: str
    duration_days: int
    depart_date: str
    return_date: str | None = None
    user_currency: str = "USD"
    travelers: int = 1

class RegionalFlightPrice(BaseModel):
    region: str
    country: str
    device: str
    raw_price: float
    raw_currency: str
    usd_price: float
    savings_vs_user: float = 0.0
    booking_url: str = ""

class HotelOption(BaseModel):
    tier: str
    name: str
    usd_price_per_night: float
    regional_discount_pct: float
    booking_region: str
    booking_url: str = ""

class TripResponse(BaseModel):
    origin: str
    destination: str
    depart_date: str
    user_currency: str
    executive_summary: str
    max_savings_usd: float
    best_flight_region: str
    best_flight_price_usd: float
    user_flight_price_usd: float
    flight_audit: list[RegionalFlightPrice]
    hotel_options: list[HotelOption]
    itinerary_markdown: str
    booking_instructions: str


# ── Link helpers ───────────────────────────────────────────────────────────────

def _google_flights_url(origin: str, destination: str, depart_date: str,
                         return_date: str | None, travelers: int, currency: str, gl: str) -> str:
    d = depart_date.replace("-", "")
    tfs = f"{origin}{d}"
    if return_date:
        r = return_date.replace("-", "")
        tfs += f"*{destination}{r}"
    return (
        f"https://www.google.com/travel/flights/search"
        f"?tfs={tfs}&curr={currency}&gl={gl}&hl=en&adults={travelers}"
    )

def _google_hotels_url(city: str, check_in: str, check_out: str, adults: int,
                        currency: str, gl: str, hotel_name: str = "") -> str:
    import urllib.parse
    q = urllib.parse.quote(f"{hotel_name} {city}".strip() if hotel_name else f"hotels in {city}")
    return (
        f"https://www.google.com/travel/hotels/search"
        f"?q={q}&checkin={check_in}&checkout={check_out}&adults={adults}"
        f"&curr={currency}&gl={gl}&hl=en"
    )


# ── Scraping helpers ───────────────────────────────────────────────────────────

def _mock_flight_price(country: str, device: str) -> dict:
    base = {"US": 425, "GB": 310, "BR": 390, "TR": 340, "IN": 360, "DE": 395, "FR": 400, "JP": 450}.get(country, 410)
    mult = 0.97 if device == "Mobile" else 1.0
    currency = COUNTRY_CURRENCY.get(country, "USD")
    return {"price": round(base * mult * random.uniform(0.96, 1.04), 2), "currency": currency}


def _mock_hotels(city: str, country: str) -> list[dict]:
    base = {"US": 180, "GB": 150, "BR": 80, "TR": 70, "IN": 55, "DE": 160, "FR": 170, "JP": 200}.get(country, 130)
    currency = COUNTRY_CURRENCY.get(country, "USD")
    return [
        {"name": f"Budget Inn {city}", "price": round(base * 0.5 * random.uniform(0.9, 1.1), 2), "currency": currency},
        {"name": f"City Hotel {city}", "price": round(base * random.uniform(0.9, 1.1), 2), "currency": currency},
        {"name": f"Grand Hotel {city}", "price": round(base * 2.5 * random.uniform(0.9, 1.1), 2), "currency": currency},
    ]


def _scrape_flights(origin: str, destination: str, depart_date: str,
                    country: str, device: str,
                    travelers: int = 1, return_date: str | None = None) -> dict:
    currency = COUNTRY_CURRENCY.get(country, "USD")
    gl = COUNTRY_GL.get(country, "us")
    fallback_url = _google_flights_url(origin, destination, depart_date, return_date, travelers, currency, gl)

    if not apify:
        return {**_mock_flight_price(country, device), "booking_url": fallback_url}

    try:
        run_input = {
            "departure_id": origin,
            "arrival_id": destination,
            "outbound_date": depart_date,
            "adults": travelers,
            "currency": currency,
            "hl": "en",
            "gl": gl,
            "max_pages": 1,
        }
        if return_date:
            run_input["return_date"] = return_date

        print(f"  [flights] {origin}->{destination} gl={gl} {currency} ({device})")
        run = apify.actor(FLIGHT_ACTOR).call(run_input=run_input)

        if run and "defaultDatasetId" in run:
            items = list(apify.dataset(run["defaultDatasetId"]).iterate_items())
            if items:
                item = items[0]
                all_flights = item.get("best_flights", []) + item.get("other_flights", [])
                if all_flights:
                    cheapest = min(all_flights, key=lambda f: float(f.get("price", 9e9)))
                    price = float(cheapest.get("price", 0))
                    if price > 0:
                        token = cheapest.get("booking_token") or cheapest.get("departure_token")
                        if token:
                            booking_url = f"https://www.google.com/travel/flights/booking?tkt={token}&curr={currency}&gl={gl}&hl=en"
                        else:
                            booking_url = fallback_url
                        print(f"    {len(all_flights)} options, min={price} {currency}")
                        return {"price": price, "currency": currency, "booking_url": booking_url}
    except Exception as e:
        print(f"  [flights] error ({country}/{device}): {str(e)[:100]}")

    return {**_mock_flight_price(country, device), "booking_url": fallback_url}


def _scrape_hotels(destination_iata: str, check_in: str, check_out: str,
                   country: str, adults: int = 2) -> list[dict]:
    city = AIRPORT_TO_CITY.get(destination_iata.upper(), destination_iata)
    currency = COUNTRY_CURRENCY.get(country, "USD")
    gl = COUNTRY_GL.get(country, "us")

    if not apify:
        return [
            {**h, "booking_url": _google_hotels_url(city, check_in, check_out, adults, currency, gl, h.get("name", ""))}
            for h in _mock_hotels(city, country)
        ]

    try:
        run_input = {
            "q": f"hotels in {city}",
            "check_in_date": check_in,
            "check_out_date": check_out,
            "adults": adults,
            "currency": currency,
            "hl": "en",
            "gl": gl,
            "max_pages": 1,
        }
        print(f"  [hotels] {city} gl={gl} {currency}")
        run = apify.actor(HOTEL_ACTOR).call(run_input=run_input)

        if run and "defaultDatasetId" in run:
            items = list(apify.dataset(run["defaultDatasetId"]).iterate_items())
            hotels = []
            for item in items[:10]:
                props = item.get("properties", [item]) if "properties" in item else [item]
                for prop in props:
                    name = prop.get("name") or prop.get("hotel_name")
                    price = prop.get("rate_per_night") or prop.get("price")
                    if name and price:
                        try:
                            link = (
                                item.get("link") or
                                prop.get("link") or
                                prop.get("url") or
                                prop.get("booking_link") or
                                _google_hotels_url(city, check_in, check_out, adults, currency, gl, name)
                            )
                            hotels.append({
                                "name": name,
                                "price": float(str(price).replace(",", "").replace("$", "")),
                                "currency": currency,
                                "booking_url": link,
                            })
                        except (ValueError, TypeError):
                            pass
            if hotels:
                print(f"    {len(hotels)} hotels in {city} via {country}")
                return hotels[:10]
    except Exception as e:
        print(f"  [hotels] error ({country}): {str(e)[:100]}")

    return [
        {**h, "booking_url": _google_hotels_url(city, check_in, check_out, adults, currency, gl, h.get("name", ""))}
        for h in _mock_hotels(city, country)
    ]


def _build_hotel_options(destination: str, check_in: str, check_out: str, travelers: int) -> list[HotelOption]:
    regions = ["US", "BR", "IN"]
    all_results = {c: _scrape_hotels(destination, check_in, check_out, c, travelers) for c in regions}

    us_hotels = all_results.get("US") or [{"price": 80, "currency": "USD"}, {"price": 150, "currency": "USD"}, {"price": 300, "currency": "USD"}]
    us_prices = sorted(to_usd(h["price"], h["currency"]) for h in us_hotels)
    n = len(us_prices)
    tiers = [
        ("Budget", us_prices[n // 4]),
        ("Mid", us_prices[n // 2]),
        ("Luxury", us_prices[int(n * 0.75)]),
    ]

    options = []
    for tier_name, target_usd in tiers:
        best_usd = target_usd
        best_region = "US"
        best_name = f"{tier_name} Hotel"

        best_url = ""
        for country, hotels in all_results.items():
            for h in hotels:
                usd = to_usd(h["price"], h["currency"])
                if abs(usd - target_usd) <= target_usd * 0.4 and usd < best_usd:
                    best_usd = usd
                    best_region = country
                    best_name = h.get("name", best_name)
                    best_url = h.get("booking_url", "")

        discount = round((target_usd - best_usd) / target_usd * 100, 1) if target_usd > 0 else 0.0
        options.append(HotelOption(
            tier=tier_name,
            name=best_name,
            usd_price_per_night=best_usd,
            regional_discount_pct=max(discount, 0.0),
            booking_region=best_region,
            booking_url=best_url,
        ))

    return options


# ── Gemini ─────────────────────────────────────────────────────────────────────

def _gemini_prompt(req: TripRequest, best_flight: RegionalFlightPrice, hotels: list[HotelOption], savings: float) -> str:
    hotel_lines = "\n".join(
        f"- {h.tier}: {h.name} @ ${h.usd_price_per_night:.2f}/night (book via {h.booking_region}, save {h.regional_discount_pct}%)"
        for h in hotels
    )
    city = AIRPORT_TO_CITY.get(req.destination.upper(), req.destination)
    return f"""You are the Global Arbitrage Travel Architect. Generate a complete travel plan.

Trip Details:
- Route: {req.origin} → {req.destination} ({city})
- Dates: {req.depart_date} to {req.return_date or 'open return'}
- Duration: {req.duration_days} days, {req.travelers} traveler(s)

Best Flight: ${best_flight.usd_price:.2f} (book via {best_flight.country} / gl={COUNTRY_GL.get(best_flight.country, '?')}, {best_flight.device})
Hotels:
{hotel_lines}

Total arbitrage savings vs. US baseline: ${savings:.2f} USD

Produce exactly these sections:

## Executive Summary
One paragraph: what the arbitrage gap is, which regions to exploit, and the total saving.

## Day-by-Day Itinerary
Day 1 through Day {req.duration_days}. Each day: **Morning**, **Afternoon**, **Evening** blocks.
- Specific activities, estimated cost in local currency
- Transport tip (metro line, bus number, local app)
- Include exactly 2 "hidden gem" non-tourist spots across the whole trip (label them ★ Hidden Gem)

## Booking Instructions
Numbered step-by-step:
1. Which country IP / VPN to use for flights and why
2. Which currency to pay in
3. Which country IP / VPN for hotels and why
4. Order of operations (flight first, then hotel, etc.)

Keep it expert, concise, markdown."""


async def _call_gemini(prompt: str) -> str:
    if not gemini:
        return _fallback_itinerary()
    try:
        response = await asyncio.to_thread(
            gemini.models.generate_content,
            model="gemini-3.1-flash-lite-preview",
            contents=prompt,
        )
        return response.text
    except Exception as e:
        print(f"[gemini] error: {str(e)[:120]}")
        return _fallback_itinerary()


def _fallback_itinerary() -> str:
    return """## Executive Summary
Gemini API key not configured or unavailable.

## Day-by-Day Itinerary
Add GEMINI_API_KEY to .env to generate a personalized itinerary.

## Booking Instructions
1. Set your VPN to the cheapest region shown in the Flight Audit table.
2. Open an incognito window and search Google Flights in that region's currency.
3. Repeat for hotels using the booking region shown in the Hotel Options table."""


# ── Routes ─────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/currency-rates")
async def get_currency_rates():
    return USD_RATES


@app.post("/audit", response_model=AuditResponse)
async def audit_price(request: AuditRequest):
    fp = request.flight_params
    origin = fp.origin or "JFK" if fp else "JFK"
    destination = fp.destination or "LHR" if fp else "LHR"
    depart_date = fp.departDate or "2026-06-09" if fp else "2026-06-09"
    travelers = fp.passengers if fp else 1
    return_date = fp.returnDate if fp else None

    origin_country = AIRPORT_TO_COUNTRY.get((origin or "JFK").upper(), "US")
    dest_country = AIRPORT_TO_COUNTRY.get((destination or "LHR").upper(), "GB")
    regions = list({origin_country, dest_country} | {"BR", "IN"})

    tasks = [
        asyncio.to_thread(_scrape_flights, origin, destination, depart_date, c, "Desktop", travelers, return_date)
        for c in regions
    ]
    raw = await asyncio.gather(*tasks, return_exceptions=True)

    user_price_usd = to_usd(request.current_price, request.currency)
    results = []
    for country, r in zip(regions, raw):
        if isinstance(r, Exception):
            r = {"price": 0.0, "currency": "USD"}
        norm = to_usd(r["price"], r["currency"])
        results.append(ScrapingResult(
            proxy_country=country,
            device="Desktop",
            price=r["price"],
            currency=r["currency"],
            normalized_price_usd=norm,
        ))

    prices = [r.normalized_price_usd for r in results if r.normalized_price_usd > 0]
    global_min = min(prices) if prices else user_price_usd
    global_max = max(prices) if prices else user_price_usd
    delta = (user_price_usd - global_min) / user_price_usd if user_price_usd else 0.0
    risk = "HIGH" if delta >= 0.15 else "MEDIUM" if delta >= 0.05 else "LOW"

    return AuditResponse(
        target_url=request.target_url,
        user_price_usd=user_price_usd,
        global_min_price=global_min,
        global_max_price=global_max,
        discrimination_delta=delta,
        results=results,
        risk_level=risk,
    )


@app.post("/plan-trip", response_model=TripResponse)
async def plan_trip(req: TripRequest):
    print(f"\n[GATA] {req.origin} → {req.destination} | {req.depart_date} | {req.duration_days}d | {req.travelers}pax")

    origin_country = AIRPORT_TO_COUNTRY.get(req.origin.upper(), "US")
    dest_country = AIRPORT_TO_COUNTRY.get(req.destination.upper(), "GB")
    regions = list({origin_country, dest_country} | set(LOW_POS_COUNTRIES))
    combos = [(c, "Desktop") for c in regions] + [(c, "Mobile") for c in regions[:2]]

    flight_tasks = [
        asyncio.to_thread(_scrape_flights, req.origin, req.destination, req.depart_date,
                          country, device, req.travelers, req.return_date)
        for country, device in combos
    ]
    raw_flights = await asyncio.gather(*flight_tasks, return_exceptions=True)

    flight_audit: list[RegionalFlightPrice] = []
    for (country, device), result in zip(combos, raw_flights):
        if isinstance(result, Exception):
            continue
        usd = to_usd(result["price"], result["currency"])
        if usd > 0:
            flight_audit.append(RegionalFlightPrice(
                region=f"{country}-{device[0]}",
                country=country,
                device=device,
                raw_price=result["price"],
                raw_currency=result["currency"],
                usd_price=usd,
                booking_url=result.get("booking_url", ""),
            ))

    user_entry = next((r for r in flight_audit if r.country == origin_country and r.device == "Desktop"), None)
    user_usd = user_entry.usd_price if user_entry else (flight_audit[0].usd_price if flight_audit else 500.0)

    best_flight = min(flight_audit, key=lambda r: r.usd_price) if flight_audit else RegionalFlightPrice(
        region="US-D", country="US", device="Desktop", raw_price=500, raw_currency="USD", usd_price=500
    )
    for r in flight_audit:
        r.savings_vs_user = round(user_usd - r.usd_price, 2)

    check_in = req.depart_date
    check_out = (datetime.strptime(req.depart_date, "%Y-%m-%d") + timedelta(days=req.duration_days)).strftime("%Y-%m-%d")

    hotels = await asyncio.to_thread(_build_hotel_options, req.destination, check_in, check_out, req.travelers)
    max_savings = round(user_usd - best_flight.usd_price, 2)

    itinerary_md = await _call_gemini(_gemini_prompt(req, best_flight, hotels, max_savings))

    parts = itinerary_md.split("## Booking Instructions", 1)
    itinerary_part = parts[0].strip()
    booking_part = ("## Booking Instructions" + parts[1]).strip() if len(parts) > 1 else ""

    exec_summary = ""
    if "## Executive Summary" in itinerary_part:
        exec_summary = itinerary_part.split("## Executive Summary", 1)[1].split("##")[0].strip()

    print(f"[GATA] best=${best_flight.usd_price:.2f} via {best_flight.country} | savings=${max_savings:.2f}")

    return TripResponse(
        origin=req.origin,
        destination=req.destination,
        depart_date=req.depart_date,
        user_currency=req.user_currency,
        executive_summary=exec_summary or f"Book via {best_flight.country} to save ${max_savings:.2f}.",
        max_savings_usd=max_savings,
        best_flight_region=best_flight.region,
        best_flight_price_usd=best_flight.usd_price,
        user_flight_price_usd=user_usd,
        flight_audit=flight_audit,
        hotel_options=hotels,
        itinerary_markdown=itinerary_part,
        booking_instructions=booking_part,
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
