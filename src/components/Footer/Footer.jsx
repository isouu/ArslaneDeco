import { Mail, MapPin, Phone } from 'lucide-react'

import Logo from '../default/Logo'

const Footer = () => {
  return (
    <footer className="bg-[var(--primary)] text-white">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-2 lg:gap-32 ">
          <Logo inverse />
          <div>
            
            <h3 className="text-lg font-semibold text-white">Nous contacter</h3>
            <ul className="mt-4 space-y-4 text-sm text-gray-300">
              <li className="flex items-center gap-3">
                <Phone size={16} className="text-[var(--soft)]" />
                <span className='text-white'>+213 7 75 83 36 92</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={16} className="text-[var(--soft)]" />
                <span className='text-white'>arslane2335@gmail.com</span>
              </li>
              <li className="flex items-center gap-3">
                <MapPin size={16} className="text-[var(--soft)]" />
                <span className='text-white'>Annaba, Algérie</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-700 pt-6 text-sm text-gray-400 md:flex-row lg:justify-center">
          <p>© 2026 ArslaneDecor. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
