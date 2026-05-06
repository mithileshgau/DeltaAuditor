export interface ScrapingResult {
  proxy_country: string;
  device: string;
  price: number;
  currency: string;
  normalized_price_usd: number;
}

export interface AuditRequest {
  target_url: string;
  current_price: number;
  currency?: string;
}

export interface AuditResponse {
  target_url: string;
  user_price_usd: number;
  global_min_price: number;
  global_max_price: number;
  discrimination_delta: number;
  results: ScrapingResult[];
  risk_level: "LOW" | "MEDIUM" | "HIGH";
}

export interface CurrencyRates {
  [key: string]: number;
}

export interface StatusMessage {
  agent: number;
  status: string;
  timestamp: number;
}

export interface TripRequest {
  origin: string;
  destination: string;
  duration_days: number;
  depart_date: string;
  return_date?: string;
  user_currency: string;
  travelers: number;
}

export interface RegionalFlightPrice {
  region: string;
  country: string;
  device: string;
  raw_price: number;
  raw_currency: string;
  usd_price: number;
  savings_vs_user: number;
  booking_url: string;
}

export interface HotelOption {
  tier: string;
  name: string;
  usd_price_per_night: number;
  regional_discount_pct: number;
  booking_region: string;
  booking_url: string;
}

export interface TripResponse {
  origin: string;
  destination: string;
  depart_date: string;
  user_currency: string;
  executive_summary: string;
  max_savings_usd: number;
  best_flight_region: string;
  best_flight_price_usd: number;
  user_flight_price_usd: number;
  flight_audit: RegionalFlightPrice[];
  hotel_options: HotelOption[];
  itinerary_markdown: string;
  booking_instructions: string;
}
