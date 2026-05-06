import { useEffect, useState } from 'react';
import SidePanel from './components/SidePanel';
import type { StatusMessage, AuditResponse } from '../../shared/schemas';

function App() {
  const [currentUrl, setCurrentUrl] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [statusMessages, setStatusMessages] = useState<StatusMessage[]>([]);
  const [auditResult, setAuditResult] = useState<AuditResponse | null>(null);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.url) {
        setCurrentUrl(tabs[0].url);
      }
    });
  }, []);

  const handleScan = async (price: number, currency: string) => {
    setIsScanning(true);
    setStatusMessages([]);
    setAuditResult(null);

    try {
      const backendUrl = 'http://127.0.0.1:8000';

      const statusUpdates = [
        { agent: 1, status: 'Spoofing Tokyo...' },
        { agent: 2, status: 'Bypassing Anti-Bot...' },
        { agent: 3, status: 'Rotating Residential Proxy...' },
      ];

      statusUpdates.forEach((msg, idx) => {
        setTimeout(() => {
          setStatusMessages((prev) => [...prev, { ...msg, timestamp: Date.now() }]);
        }, idx * 1000);
      });

      const response = await fetch(`${backendUrl}/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_url: currentUrl,
          current_price: price,
          currency,
        }),
      });

      if (!response.ok) {
        throw new Error(`Backend error: ${response.statusText}`);
      }

      const result: AuditResponse = await response.json();
      setAuditResult(result);

      setStatusMessages((prev) => [
        ...prev,
        {
          agent: 0,
          status: `Scan complete. Risk Level: ${result.risk_level}`,
          timestamp: Date.now(),
        },
      ]);
    } catch (error) {
      setStatusMessages((prev) => [
        ...prev,
        {
          agent: 0,
          status: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <SidePanel
        currentUrl={currentUrl}
        isScanning={isScanning}
        statusMessages={statusMessages}
        auditResult={auditResult}
        onScan={handleScan}
      />
    </div>
  );
}

export default App;
