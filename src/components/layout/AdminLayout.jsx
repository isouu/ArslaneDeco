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
        <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-5">
          <div className="min-w-0 shrink">
            <Logo />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Se déconnecter"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#001B48] px-3 text-xs font-bold text-white shadow-md shadow-[#001B48]/20 transition hover:bg-[#02457A] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#018ABE] sm:h-11 sm:gap-2 sm:px-5 sm:text-sm"
          >
            <LogOut size={18} strokeWidth={2.4} aria-hidden="true" />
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
                {/*NavBar of the admin*/}
                {links.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex shrink-0 items-center gap-2 border-b-[3px] px-4 py-3 text-xs font-semibold transition-colors duration-200 sm:px-5 sm:text-sm ${
                        isActive
                          ? 'border-[#018ABE] bg-[#D6E8EE] text-[#001B48]'
                          : 'border-transparent text-[#02457A] hover:border-[#97CADB] hover:bg-[#D6E8EE]/50 hover:text-[#001B48]'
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
