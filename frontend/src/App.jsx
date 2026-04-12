import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import StorePage from './pages/StorePage'
import InquiriesPage from './pages/InquiriesPage'
import ProductsAdminPage from './pages/ProductsAdminPage'
import InsightsPage from './pages/InsightsPage'
import OrdersPage from './pages/OrdersPage'
import {
  ShoppingBag, MessageSquare, BarChart2, Package, LayoutDashboard
} from 'lucide-react'

const adminLinks = [
  { to: '/admin/inquiries', label: 'Inquiries', icon: MessageSquare },
  { to: '/admin/products',  label: 'Products',  icon: Package },
  { to: '/admin/orders',    label: 'Orders',    icon: ShoppingBag },
  { to: '/admin/insights',  label: 'Insights',  icon: BarChart2 },
]

function AdminLayout({ children }) {
  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-gray-100 flex flex-col py-6 px-3 gap-1 shrink-0">
        <div className="flex items-center gap-2 px-3 mb-6">
          <div className="w-8 h-8 rounded-lg bg-forest-500 flex items-center justify-center">
            <LayoutDashboard size={16} className="text-white" />
          </div>
          <span className="font-display font-700 text-gray-900 text-sm">ShopBot Admin</span>
        </div>
        {adminLinks.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-forest-50 text-forest-700'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
        <div className="mt-auto px-3">
          <NavLink
            to="/"
            className="flex items-center gap-2 text-xs text-gray-400 hover:text-forest-600 transition-colors"
          >
            ← View Store
          </NavLink>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StorePage />} />
        <Route path="/admin/inquiries" element={<AdminLayout><InquiriesPage /></AdminLayout>} />
        <Route path="/admin/products"  element={<AdminLayout><ProductsAdminPage /></AdminLayout>} />
        <Route path="/admin/orders"    element={<AdminLayout><OrdersPage /></AdminLayout>} />
        <Route path="/admin/insights"  element={<AdminLayout><InsightsPage /></AdminLayout>} />
      </Routes>
    </BrowserRouter>
  )
}