import { useState } from 'react'
import NavLink from './NavLink'
import Logo from '../default/Logo'
import MobileMenuButton from '../default/MobileMenuButton'
import Sidebar from './Sidebar'

const navItems = [
  { label: 'Accueil', link: '/#home' },
  { label: 'Prestations', link: '/#services' },
  { label: 'Projets', link: '/#projects' },
  { label: 'À propos', link: '/#about' },
  { label: 'Demander un devis', link: '/demander-un-devis' },
]

const Navbar = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <>
      <nav className="sticky top-0 z-50 w-full bg-white shadow-sm">
        <div className="flex items-center justify-between px-5 py-4">
          <Logo />

          <MobileMenuButton
            isOpen={isSidebarOpen}
            onClick={() => setIsSidebarOpen((prev) => !prev)}
          />

          <div className="hidden items-center text-xl gap-6 md:flex">
            {navItems.map((item) => (
              <NavLink key={item.label} label={item.label} link={item.link} />
            ))}
          </div>
        </div>
      </nav>

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        navItems={navItems}
      />
    </>
  )
}

export default Navbar
