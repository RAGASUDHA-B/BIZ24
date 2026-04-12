import { useEffect, useState } from 'react'
import { getOrders, updateOrder } from '../api'
import { ShoppingBag, RefreshCw } from 'lucide-react'

const STATUS_OPTIONS = ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled']

function orderBadge(s) {
  const map = {
    confirmed:  'bg-blue-100 text-blue-700',
    processing: 'bg-yellow-100 text-yellow-700',
    shipped:    'bg-purple-100 text-purple-700',
    delivered:  'bg-green-100 text-green-700',
    cancelled:  'bg-red-100 text-red-600',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${map[s] || 'bg-gray-100 text-gray-600'}`}>
      {s}
    </span>
  )
}

export default function OrdersPage() {
  const [orders, setOrders]   = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    getOrders().then(setOrders).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleStatus = async (id, status) => {
    await updateOrder(id, status)
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-gray-900">Orders</h1>
          <p className="text-sm text-gray-400 mt-0.5">{orders.length} total orders</p>
        </div>
        <button onClick={load} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <RefreshCw size={16} className={`text-gray-500 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-gray-400">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2" /> Loading…
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <ShoppingBag size={36} className="mx-auto mb-2 opacity-30" />
            No orders yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Update</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o, idx) => (
                <tr key={o.id} className={`border-b border-gray-50 hover:bg-gray-50 ${idx % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                  <td className="px-4 py-3 font-mono font-semibold text-xs text-gray-700">{o.id}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{o.customer_id?.replace('+', '') || '—'}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{o.product_id || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{o.quantity || '—'}</td>
                  <td className="px-4 py-3">{orderBadge(o.status)}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                    {o.timestamp ? new Date(o.timestamp).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={e => handleStatus(o.id, e.target.value)}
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