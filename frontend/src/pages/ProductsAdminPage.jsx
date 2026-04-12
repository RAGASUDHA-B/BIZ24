import { useEffect, useState } from 'react'
import { getProducts, createProduct, updateProduct, deleteProduct } from '../api'
import { Plus, Pencil, Trash2, RefreshCw, PackageX, CheckCircle } from 'lucide-react'

const EMPTY_FORM = { name: '', price: '', stock: '', image_url: '' }

export default function ProductsAdminPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing]   = useState(null) // product id being edited
  const [form, setForm]         = useState(EMPTY_FORM)
  const [saving, setSaving]     = useState(false)

  const load = () => {
    setLoading(true)
    getProducts().then(setProducts).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setShowForm(true) }
  const openEdit   = (p)  => {
    setEditing(p.id)
    setForm({ name: p.name, price: p.price, stock: p.stock, image_url: p.image_url || '' })
    setShowForm(true)
  }
  const closeForm  = ()   => { setShowForm(false); setEditing(null); setForm(EMPTY_FORM) }

  const handleSave = async () => {
    if (!form.name || !form.price) return
    setSaving(true)
    try {
      const data = { ...form, price: Number(form.price), stock: Number(form.stock) }
      if (editing) {
        const updated = await updateProduct(editing, data)
        setProducts(prev => prev.map(p => p.id === editing ? { ...p, ...updated } : p))
      } else {
        const created = await createProduct(data)
        setProducts(prev => [...prev, created])
      }
      closeForm()
    } catch (e) {
      alert('Error saving product: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return
    await deleteProduct(id)
    setProducts(prev => prev.filter(p => p.id !== id))
  }

  const handleRestock = async (p) => {
    const qty = prompt(`Enter new stock quantity for "${p.name}":`, p.stock)
    if (qty === null || isNaN(Number(qty))) return
    const updated = await updateProduct(p.id, { stock: Number(qty) })
    setProducts(prev => prev.map(x => x.id === p.id ? { ...x, stock: Number(qty) } : x))
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-gray-900">Products</h1>
          <p className="text-sm text-gray-400 mt-0.5">{products.length} products in catalogue</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
            <RefreshCw size={16} className={`text-gray-500 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-forest-600 hover:bg-forest-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
          >
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md mx-4">
            <h2 className="font-display font-bold text-xl mb-5">
              {editing ? 'Edit Product' : 'Add New Product'}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Product Name *</label>
                <input
                  className="w-full"
                  placeholder="e.g. Organic Rice 5kg"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Price (₹) *</label>
                  <input
                    type="number" min="0" className="w-full"
                    placeholder="0.00"
                    value={form.price}
                    onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Stock Units</label>
                  <input
                    type="number" min="0" className="w-full"
                    placeholder="0"
                    value={form.stock}
                    onChange={e => setForm(f => ({ ...f, stock: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Image URL</label>
                <input
                  className="w-full"
                  placeholder="https://…"
                  value={form.image_url}
                  onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={closeForm}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.name || !form.price}
                className="flex-1 py-2.5 rounded-xl bg-forest-600 text-white text-sm font-medium hover:bg-forest-700 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving…' : editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Products Grid */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <RefreshCw size={28} className="animate-spin mx-auto mb-2" />
          Loading…
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <PackageX size={40} className="mx-auto mb-3 opacity-30" />
          <p>No products yet. Add your first one!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map(p => (
            <div key={p.id} className="card flex flex-col">
              {/* Image */}
              <div className="relative aspect-video bg-gray-100">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
                )}
                {p.stock === 0 && (
                  <span className="absolute top-2 left-2 badge-oos">Out of Stock</span>
                )}
              </div>
              {/* Details */}
              <div className="p-4 flex flex-col flex-1 gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-900 text-sm leading-tight">{p.name}</p>
                    <p className="font-mono text-xs text-gray-400 mt-0.5">{p.id}</p>
                  </div>
                  <p className="text-forest-600 font-bold text-base whitespace-nowrap">₹{Number(p.price).toLocaleString('en-IN')}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium ${p.stock > 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                  </span>
                </div>
                {/* Actions */}
                <div className="flex gap-2 mt-auto pt-2 border-t border-gray-50">
                  <button
                    onClick={() => handleRestock(p)}
                    className="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 rounded-lg bg-forest-50 text-forest-700 hover:bg-forest-100 font-medium transition-colors"
                  >
                    <CheckCircle size={12} /> Restock
                  </button>
                  <button
                    onClick={() => openEdit(p)}
                    className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-400 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}