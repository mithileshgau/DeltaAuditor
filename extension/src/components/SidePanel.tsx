import { useState } from 'react';
import type { StatusMessage, AuditResponse } from '../../../shared/schemas';

interface SidePanelProps {
  currentUrl: string;
  isScanning: boolean;
  statusMessages: StatusMessage[];
  auditResult: AuditResponse | null;
  onScan: (price: number, currency: string) => void;
}

export default function SidePanel({
  currentUrl,
  isScanning,
  statusMessages,
  auditResult,
  onScan,
}: SidePanelProps) {
  const [inputPrice, setInputPrice] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(inputPrice);
    if (!isNaN(price) && price > 0) {
      onScan(price, selectedCurrency);
      setInputPrice('');
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'HIGH':
        return 'bg-danger-100 border-danger-500 text-danger-600';
      case 'MEDIUM':
        return 'bg-warning-100 border-warning-500 text-warning-600';
      case 'LOW':
        return 'bg-success-100 border-success-500 text-success-600';
      default:
        return 'bg-gray-100 border-gray-500 text-gray-600';
    }
  };

  const getRiskBadgeColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'HIGH':
        return 'bg-danger-500 text-white';
      case 'MEDIUM':
        return 'bg-warning-500 text-white';
      case 'LOW':
        return 'bg-success-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 space-y-6">
      <header className="text-center border-b pb-4">
        <h1 className="text-2xl font-bold text-gray-900">Price Auditor</h1>
        <p className="text-sm text-gray-600 mt-1">Detect price discrimination</p>
      </header>

      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">Current URL</h2>
        <p className="text-xs text-gray-600 truncate break-words">{currentUrl || 'No URL detected'}</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg border border-gray-200 space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Your Price
          </label>
          <input
            type="number"
            step="0.01"
            placeholder="e.g., 99.99"
            value={inputPrice}
            onChange={(e) => setInputPrice(e.target.value)}
            disabled={isScanning}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Currency
          </label>
          <select
            value={selectedCurrency}
            onChange={(e) => setSelectedCurrency(e.target.value)}
            disabled={isScanning}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
          >
            <option>USD</option>
            <option>EUR</option>
            <option>GBP</option>
            <option>JPY</option>
            <option>BRL</option>
            <option>INR</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={isScanning || !inputPrice}
          className="w-full py-2 px-4 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isScanning ? 'Scanning...' : 'Scan for Discrimination'}
        </button>
      </form>

      {statusMessages.length > 0 && (
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Status Feed</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {statusMessages.map((msg, idx) => (
              <div key={idx} className="text-xs text-gray-600 flex items-start space-x-2">
                <span className="inline-block w-1.5 h-1.5 bg-blue-500 rounded-full mt-1 flex-shrink-0" />
                <span>
                  {msg.agent > 0 ? `Agent ${msg.agent}: ` : ''}
                  {msg.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {auditResult && (
        <div className={`p-4 rounded-lg border ${getRiskColor(auditResult.risk_level)}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Truth Dashboard</h3>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getRiskBadgeColor(auditResult.risk_level)}`}>
              {auditResult.risk_level} RISK
            </span>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-700">Your Price:</span>
              <span className="font-semibold">${auditResult.user_price_usd.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-700">Global Min:</span>
              <span className="font-semibold">${auditResult.global_min_price.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-700">Global Max:</span>
              <span className="font-semibold">${auditResult.global_max_price.toFixed(2)}</span>
            </div>

            <div className="border-t pt-3 flex justify-between">
              <span className="text-gray-700">Discrimination Delta:</span>
              <span className="font-bold">
                {(auditResult.discrimination_delta * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {auditResult.results.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <h4 className="text-xs font-semibold mb-3 text-gray-700">Regional Prices</h4>
              <div className="space-y-2">
                {auditResult.results.map((result, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span>
                      {result.proxy_country} ({result.device})
                    </span>
                    <span className="font-mono">
                      ${result.normalized_price_usd.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
