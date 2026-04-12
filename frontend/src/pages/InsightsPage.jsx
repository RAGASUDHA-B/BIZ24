import { useEffect, useState } from 'react'
import { getInsights } from '../api'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import { TrendingUp, ShoppingBag, MessageSquare, AlertTriangle, RefreshCw, Sparkles } from 'lucide-react'

// ── API helper for AI suggestions ─────────────────────────────
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function getAISuggestions() {
  const res = await fetch(`${BASE}/insights/suggestions`)
  if (!res.ok) throw new Error('Failed to fetch suggestions')
  return res.json()
}

// ── Stat Card ─────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-400">{label}</p>
      </div>
    </div>
  )
}

const HOUR_LABELS = Array.from({ length: 24 }, (_, i) => {
  const h = i % 12 || 12
  return `${h}${i < 12 ? 'am' : 'pm'}`
})

const COLORS = ['#22c55e', '#16a34a', '#15803d', '#166534', '#4ade80', '#86efac']

// ── Main Page ─────────────────────────────────────────────────
export default function InsightsPage() {

  // all useState hooks together at the top
  const [data, setData]               = useState(null)
  const [loading, setLoading]         = useState(true)
  const [suggestions, setSuggestions] = useState('')
  const [loadingAI, setLoadingAI]     = useState(false)
  const [aiError, setAiError]         = useState('')

  // load insights data
  const load = () => {
    setLoading(true)
    getInsights()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  // fetch AI suggestions
  const fetchSuggestions = async () => {
    setLoadingAI(true)
    setAiError('')
    setSuggestions('')
    try {
      const result = await getAISuggestions()
      setSuggestions(result.suggestions)
    } catch (e) {
      setAiError('Could not get suggestions. Make sure GEMINI_API_KEY is set and backend is running.')
    } finally {
      setLoadingAI(false)
    }
  }

  useEffect(load, [])

  // loading state
  if (loading || !data) return (
    <div className="p-6 flex items-center justify-center h-64 text-gray-400">
      <RefreshCw size={28} className="animate-spin mr-2" /> Loading insights…
    </div>
  )

  const { summary, top_products, peak_hours, out_of_stock_demand } = data
  const peakData = peak_hours.map((d, i) => ({ hour: HOUR_LABELS[i], count: d.count }))
  const peakMax  = Math.max(...peakData.map(d => d.count), 1)

  return (
    <div className="p-6 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-gray-900">Insights</h1>
          <p className="text-sm text-gray-400 mt-0.5">Business analytics from WhatsApp conversations</p>
        </div>
        <button onClick={load} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <RefreshCw size={16} className="text-gray-500" />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Inquiries"       value={summary.total_inquiries}          icon={MessageSquare} color="bg-blue-500" />
        <StatCard label="Total Orders"          value={summary.total_orders}             icon={ShoppingBag}   color="bg-forest-500" />
        <StatCard label="Confirmed Orders"      value={summary.confirmed_orders}         icon={TrendingUp}    color="bg-purple-500" />
        <StatCard label="Out of Stock Products" value={summary.products_out_of_stock}    icon={AlertTriangle} color="bg-red-400" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Top Products */}
        <div className="card p-5">
          <h2 className="font-display font-bold text-lg text-gray-900 mb-4">Top Products by Inquiry</h2>
          {top_products.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No inquiry data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={top_products} layout="vertical" margin={{ left: 0, right: 16 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                  formatter={(v) => [v, 'Inquiries']}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {top_products.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Peak Hours */}
        <div className="card p-5">
          <h2 className="font-display font-bold text-lg text-gray-900 mb-4">Peak Demand Hours</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={peakData} margin={{ left: -20 }}>
              <XAxis dataKey="hour" tick={{ fontSize: 9 }} interval={1} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                formatter={(v) => [v, 'Inquiries']}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {peakData.map((d, idx) => (
                  <Cell
                    key={idx}
                    fill={d.count === peakMax && peakMax > 0 ? '#22c55e' : '#dcfce7'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Waiting List / Out of Stock Demand */}
      {out_of_stock_demand.length > 0 && (
        <div className="card p-5">
          <h2 className="font-display font-bold text-lg text-gray-900 mb-4">
            🔔 Waiting List — Out-of-Stock Demand
          </h2>
          <div className="space-y-2">
            {out_of_stock_demand.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between p-3 bg-red-50 rounded-xl">
                <div>
                  <p className="font-semibold text-sm text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-400 font-mono">{item.product_id}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-red-600 text-lg">{item.waiting}</p>
                  <p className="text-xs text-gray-400">waiting</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Suggestions Card */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display font-bold text-lg text-gray-900 flex items-center gap-2">
              <Sparkles size={18} className="text-forest-500" />
              AI Business Suggestions
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">Powered by Google Gemini</p>
          </div>
          <button
            onClick={fetchSuggestions}
            disabled={loadingAI}
            className="flex items-center gap-2 text-sm bg-forest-600 text-white px-4 py-2 rounded-xl hover:bg-forest-700 disabled:opacity-50 transition-colors"
          >
            {loadingAI
              ? <><RefreshCw size={13} className="animate-spin" /> Thinking…</>
              : <><Sparkles size={13} /> Get Suggestions</>
            }
          </button>
        </div>

        {/* Loading state */}
        {loadingAI && (
          <div className="flex items-center gap-2 text-gray-400 text-sm py-6 justify-center">
            <RefreshCw size={14} className="animate-spin" />
            Gemini is analysing your business data…
          </div>
        )}

        {/* Suggestions result */}
        {suggestions && !loadingAI && (
          <div className="bg-forest-50 border border-forest-100 rounded-xl p-4">
            <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
              {suggestions}
            </p>
          </div>
        )}

        {/* Error state */}
        {aiError && !loadingAI && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4">
            <p className="text-red-500 text-sm">{aiError}</p>
          </div>
        )}

        {/* Empty state */}
        {!suggestions && !loadingAI && !aiError && (
          <div className="text-center py-8">
            <Sparkles size={28} className="mx-auto mb-2 text-gray-200" />
            <p className="text-gray-400 text-sm">
              Click <strong>Get Suggestions</strong> to get AI-powered advice based on your real sales data
            </p>
          </div>
        )}
      </div>

    </div>
  )
}