import { useEffect } from 'react'
import {
  FileText,
  LayoutDashboard,
  ClipboardList,
  Users,
  ChevronRight,
  LogOut,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Logo from '@/components/default/Logo'
import { clearAuthToken } from '@/lib/api'
import useAdminRequestsCount from '@/lib/useAdminRequestsCount'
import { connectAdminRealtime } from '@/lib/adminRealtime'

const links = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/requests', label: 'Demandes de devis', icon: ClipboardList },
  { to: '/admin/invoices', label: 'Factures', icon: FileText },
  { to: '/admin/clients', label: 'Clients', icon: Users },
]

const AdminLayoutContent = () => {
  const navigate = useNavigate()
  const newRequestCount = useAdminRequestsCount()

  useEffect(() => connectAdminRealtime(), [])

  const handleLogout = () => {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-font min-h-screen bg-white">
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 sm:px-5">
          <Logo />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full border border-gray-800 bg-gray-800 px-4 py-2 text-sm font-semibold text-white transition hover:border-gray-700 hover:bg-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-800"
          >
            <LogOut size={16} aria-hidden="true" />
            Se déconnecter
          </button>
        </div>

        <nav
          aria-label="Navigation de l’administration"
          className="border-t border-gray-200"
        >
          <div className="relative">
            <div
              className="overflow-x-auto"
              aria-label="Sections de l’administration, faites défiler horizontalement pour voir la suite"
              style={{
                msOverflowStyle: 'none',
                scrollbarWidth: 'none',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              <div className="flex w-max min-w-full flex-nowrap items-stretch lg:justify-center">
                {links.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-medium transition-colors duration-200 sm:px-5 sm:text-sm ${
                      isActive
                        ? 'border-[#78716C] bg-[#78716C]/10 text-[#57534E]'
                        : 'border-transparent text-[#44403C] hover:border-[#D6D3D1] hover:bg-[#F5F5F4] hover:text-[#57534E]'
                    }`
                  }
                >
                    <Icon size={17} />
                    <span className="whitespace-nowrap">{label}</span>
                    {label === 'Demandes de devis' && newRequestCount > 0 && (
                      <span className="rounded-full bg-[var(--cta)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {newRequestCount > 99 ? '99+' : newRequestCount}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-9 items-center justify-end bg-linear-to-l from-white via-white/90 to-transparent pr-2 text-[#C4992C] lg:hidden">
              <ChevronRight size={18} aria-hidden="true" />
            </div>
          </div>
        </nav>
      </header>

      <main className="p-5 sm:p-8">
        <Outlet />
      </main>
    </div>
  )
}

const AdminLayout = () => <AdminLayoutContent />

export default AdminLayout
