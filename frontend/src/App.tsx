import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import type { TripRequest, TripResponse, RegionalFlightPrice, HotelOption } from '../../shared/schemas'

const API = 'http://127.0.0.1:8000'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'INR', 'BRL', 'AUD', 'CAD']

type Status = { text: string; done: boolean }

const STEPS: Status[] = [
  { text: 'Scraping flights from origin region…', done: false },
  { text: 'Checking Brazil / Turkey / India prices…', done: false },
  { text: 'Running Mobile vs Desktop comparison…', done: false },
  { text: 'Scraping hotels across regions…', done: false },
  { text: 'Generating AI itinerary with Gemini…', done: false },
]

export default function App() {
  const [form, setForm] = useState<TripRequest>({
    origin: '',
    destination: '',
    duration_days: 7,
    depart_date: '',
    return_date: '',
    user_currency: 'USD',
    travelers: 1,
  })

  const [loading, setLoading] = useState(false)
  const [steps, setSteps] = useState<Status[]>([])
  const [result, setResult] = useState<TripResponse | null>(null)
  const [error, setError] = useState('')
  const [showItinerary, setShowItinerary] = useState(false)
  const [showBooking, setShowBooking] = useState(false)

  const set = (k: keyof TripRequest, v: string | number) =>
    setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    setError('')
    setShowItinerary(false)
    setShowBooking(false)

    const stepList = STEPS.map(s => ({ ...s }))
    setSteps(stepList)

    // Animate steps while waiting
    let i = 0
    const ticker = setInterval(() => {
      if (i < stepList.length) {
        setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, done: true } : s))
        i++
      }
    }, 2200)

    try {
      const payload: TripRequest = {
        ...form,
        return_date: form.return_date || undefined,
        duration_days: Number(form.duration_days),
        travelers: Number(form.travelers),
      }
      const res = await fetch(`${API}/plan-trip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const msg = await res.text()
        throw new Error(msg)
      }
      const data: TripResponse = await res.json()
      setSteps(STEPS.map(s => ({ ...s, done: true })))
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      clearInterval(ticker)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              <span className="text-indigo-400">GATA</span>
              <span className="text-slate-400 font-normal text-sm ml-2">Global Arbitrage Travel Architect</span>
            </h1>
          </div>
          <span className="text-xs text-slate-500 bg-slate-800 px-3 py-1 rounded-full">
            Powered by Gemini · Apify
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">

        {/* Hero */}
        {!result && !loading && (
          <div className="text-center py-6">
            <h2 className="text-4xl font-bold text-white mb-3">
              Find the Cheapest Way to Book Your Trip
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Scrapes Google Flights &amp; Hotels from 5+ regional proxies, detects price discrimination,
              and generates an AI itinerary — all in one click.
            </p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
          <h3 className="text-lg font-semibold text-white mb-6">Plan Your Trip</h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Origin Airport</label>
              <input
                required
                maxLength={3}
                placeholder="JFK"
                value={form.origin}
                onChange={e => set('origin', e.target.value.toUpperCase())}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Destination Airport</label>
              <input
                required
                maxLength={3}
                placeholder="LHR"
                value={form.destination}
                onChange={e => set('destination', e.target.value.toUpperCase())}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Depart Date</label>
              <input
                required
                type="date"
                value={form.depart_date}
                onChange={e => set('depart_date', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Return Date</label>
              <input
                type="date"
                value={form.return_date ?? ''}
                onChange={e => set('return_date', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Duration (days)</label>
              <input
                required
                type="number"
                min={1}
                max={30}
                value={form.duration_days}
                onChange={e => set('duration_days', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Travelers</label>
              <input
                required
                type="number"
                min={1}
                max={9}
                value={form.travelers}
                onChange={e => set('travelers', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Your Currency</label>
              <select
                value={form.user_currency}
                onChange={e => set('user_currency', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
              >
                {CURRENCIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors"
          >
            {loading ? 'Architecting…' : 'Find Best Prices & Generate Itinerary'}
          </button>
        </form>

        {/* Progress */}
        {loading && steps.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Agent Progress</h3>
            {steps.map((s, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${s.done ? 'bg-green-500 text-white' : 'bg-slate-700 text-slate-400'}`}>
                  {s.done ? '✓' : i + 1}
                </span>
                <span className={s.done ? 'text-slate-300' : 'text-slate-500'}>{s.text}</span>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-950 border border-red-800 rounded-2xl p-5 text-red-300 text-sm">
            <span className="font-semibold">Error: </span>{error}
          </div>
        )}

        {/* Results */}
        {result && <Results result={result} showItinerary={showItinerary} setShowItinerary={setShowItinerary} showBooking={showBooking} setShowBooking={setShowBooking} />}

      </main>
    </div>
  )
}

function Results({
  result,
  showItinerary, setShowItinerary,
  showBooking, setShowBooking,
}: {
  result: TripResponse
  showItinerary: boolean
  setShowItinerary: (v: boolean) => void
  showBooking: boolean
  setShowBooking: (v: boolean) => void
}) {
  return (
    <div className="space-y-6">

      {/* Savings banner */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-3 md:col-span-1 bg-gradient-to-br from-green-900/50 to-emerald-950 border border-green-700/50 rounded-2xl p-6">
          <p className="text-xs text-green-400 uppercase tracking-widest font-semibold mb-1">Max Savings</p>
          <p className="text-5xl font-black text-green-400">${result.max_savings_usd.toFixed(0)}</p>
          <p className="text-sm text-green-300/70 mt-2">vs. booking from {result.origin} at full price</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold mb-1">Best Flight</p>
          <p className="text-3xl font-bold text-white">${result.best_flight_price_usd.toFixed(0)}</p>
          <p className="text-sm text-indigo-400 mt-1">via {result.best_flight_region} · book in local currency</p>
          <p className="text-xs text-slate-500 mt-1">Your baseline: ${result.user_flight_price_usd.toFixed(0)}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold mb-2">Executive Summary</p>
          <p className="text-xs text-slate-300 leading-relaxed line-clamp-5">{result.executive_summary}</p>
        </div>
      </div>

      {/* Flight audit table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-base font-semibold text-white mb-4">Flight Audit — Regional Price Table</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left">
                <th className="pb-3 text-slate-400 font-medium">Country</th>
                <th className="pb-3 text-slate-400 font-medium">Device</th>
                <th className="pb-3 text-slate-400 font-medium">Local Price</th>
                <th className="pb-3 text-slate-400 font-medium">USD Price</th>
                <th className="pb-3 text-slate-400 font-medium text-right">Savings vs. You</th>
                <th className="pb-3 text-slate-400 font-medium text-right">Book</th>
              </tr>
            </thead>
            <tbody>
              {result.flight_audit.map((r: RegionalFlightPrice, i) => (
                <tr key={i} className={`border-b border-slate-800/50 ${r.usd_price === result.best_flight_price_usd ? 'bg-green-900/20' : ''}`}>
                  <td className="py-3 font-mono font-bold text-white">
                    {r.usd_price === result.best_flight_price_usd && <span className="text-green-400 mr-1">★</span>}
                    {r.country}
                  </td>
                  <td className="py-3 text-slate-400">{r.device}</td>
                  <td className="py-3 font-mono text-slate-300">{r.raw_price.toFixed(0)} {r.raw_currency}</td>
                  <td className="py-3 font-mono text-white">${r.usd_price.toFixed(2)}</td>
                  <td className={`py-3 font-mono text-right font-semibold ${r.savings_vs_user > 0 ? 'text-green-400' : r.savings_vs_user < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                    {r.savings_vs_user > 0 ? `-$${r.savings_vs_user.toFixed(0)}` : r.savings_vs_user < 0 ? `+$${Math.abs(r.savings_vs_user).toFixed(0)}` : '—'}
                  </td>
                  <td className="py-3 text-right">
                    {r.booking_url
                      ? <a href={r.booking_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-lg font-medium transition-colors">✈ Book</a>
                      : <span className="text-slate-600">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hotel options */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-base font-semibold text-white mb-4">Hotel Options — Best Regional Price per Tier</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {result.hotel_options.map((h: HotelOption, i) => (
            <div key={i} className="bg-slate-800/60 border border-slate-700 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${h.tier === 'Budget' ? 'bg-green-700 text-green-100' : h.tier === 'Mid' ? 'bg-blue-700 text-blue-100' : 'bg-purple-700 text-purple-100'}`}>
                  {h.tier}
                </span>
                {h.regional_discount_pct > 0 && (
                  <span className="text-xs text-green-400 font-semibold">Save {h.regional_discount_pct}%</span>
                )}
              </div>
              <p className="text-white font-medium text-sm mb-1 line-clamp-2">{h.name}</p>
              <p className="text-2xl font-bold text-white">${h.usd_price_per_night.toFixed(0)}<span className="text-sm font-normal text-slate-400">/night</span></p>
              <p className="text-xs text-indigo-400 mt-2">Book via <span className="font-bold">{h.booking_region}</span> for best price</p>
              <a
                href={h.booking_url || `https://www.google.com/travel/hotels/search?q=${encodeURIComponent(h.name)}&hl=en`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center justify-center gap-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg font-medium transition-colors w-full"
              >
                Book this hotel →
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Itinerary */}
      {result.itinerary_markdown && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <button
            onClick={() => setShowItinerary(!showItinerary)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-800/50 transition-colors"
          >
            <h3 className="text-base font-semibold text-white">Day-by-Day Itinerary</h3>
            <span className="text-slate-400 text-lg">{showItinerary ? '▲' : '▼'}</span>
          </button>
          {showItinerary && (
            <div className="px-6 pb-6 prose prose-invert prose-sm max-w-none prose-headings:text-white prose-p:text-slate-300 prose-li:text-slate-300 prose-strong:text-white">
              <ReactMarkdown>{result.itinerary_markdown}</ReactMarkdown>
            </div>
          )}
        </div>
      )}

      {/* Booking instructions */}
      {result.booking_instructions && (
        <div className="bg-amber-950/40 border border-amber-700/50 rounded-2xl overflow-hidden">
          <button
            onClick={() => setShowBooking(!showBooking)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-amber-900/20 transition-colors"
          >
            <h3 className="text-base font-semibold text-amber-300">Booking Instructions</h3>
            <span className="text-amber-500 text-lg">{showBooking ? '▲' : '▼'}</span>
          </button>
          {showBooking && (
            <div className="px-6 pb-6 prose prose-sm max-w-none prose-headings:text-amber-300 prose-p:text-amber-100/80 prose-li:text-amber-100/80 prose-strong:text-amber-200 prose-ol:text-amber-100/80">
              <ReactMarkdown>{result.booking_instructions}</ReactMarkdown>
            </div>
          )}
        </div>
      )}

    </div>
  )
}
