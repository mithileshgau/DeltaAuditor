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
