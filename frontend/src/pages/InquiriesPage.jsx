import { useEffect, useState } from 'react'
import { getInquiries, updateInquiry } from '../api'
import { MessageSquare, RefreshCw, Filter } from 'lucide-react'

const STATUS_OPTIONS = ['new', 'replied', 'confirmed']

function statusBadge(s) {
  const map = { new: 'badge-new', replied: 'badge-replied', confirmed: 'badge-confirmed' }
  return <span className={map[s] || 'badge-new'}>{s}</span>
}

export default function InquiriesPage() {
  const [inquiries, setInquiries] = useState([])
  const [loading, setLoading]     = useState(true)
  const [filter, setFilter]       = useState('all')

  const load = () => {
    setLoading(true)
    getInquiries()
      .then(setInquiries)
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const filtered = filter === 'all'
    ? inquiries
    : inquiries.filter(i => i.status === filter)

  const handleStatus = async (id, status) => {
    await updateInquiry(id, status)
    setInquiries(prev => prev.map(i => i.id === id ? { ...i, status } : i))
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-gray-900">Inquiries</h1>
          <p className="text-sm text-gray-400 mt-0.5">{inquiries.length} total conversations</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 text-sm">
            {['all', ...STATUS_OPTIONS].map(s => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-all ${
                  filter === s ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <button onClick={load} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
            <RefreshCw size={16} className={`text-gray-500 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-gray-400">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2" />
            Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <MessageSquare size={36} className="mx-auto mb-2 opacity-30" />
            No inquiries yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Last Message</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inq, idx) => (
                <tr
                  key={inq.id}
                  className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? '' : 'bg-gray-50/50'}`}
                >
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    {inq.customer_id?.replace('+', '') || '—'}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {inq.product_id || <span className="text-gray-300">Unknown</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{inq.quantity || '—'}</td>
                  <td className="px-4 py-3 max-w-xs">
                    <p className="truncate text-gray-600">{inq.last_message || '—'}</p>
                  </td>
                  <td className="px-4 py-3">{statusBadge(inq.status)}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                    {inq.timestamp ? new Date(inq.timestamp).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={inq.status}
                      onChange={e => handleStatus(inq.id, e.target.value)}
                      className="text-xs py-1 px-2"
                    >
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}