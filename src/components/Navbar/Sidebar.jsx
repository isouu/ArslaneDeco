import { MdClose } from 'react-icons/md'

const Sidebar = ({ isOpen, onClose, navItems }) => {
  return (
    <div className={`fixed inset-0 z-30 md:hidden ${isOpen ? 'block' : 'hidden'}`}>
      <button type="button" onClick={onClose} className="absolute inset-0 bg-black/40" />

      <aside className="absolute inset-x-0 top-0 max-h-[85vh] overflow-y-auto border-b border-gray-200 bg-[#FAF8F5] p-4 shadow-lg">
        <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-3">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--moss)]">
            Menu
          </span>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-700 transition hover:bg-gray-100 hover:text-[var(--moss)]"
            aria-label="Fermer le menu"
          >
            <MdClose size={20} />
          </button>
        </div>

        <div className="space-y-2">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.link}
              onClick={onClose}
              className="block px-3 py-3 text-base font-medium text-gray-700 transition hover:bg-gray-50 hover:text-[var(--moss)]"
            >
              {item.label}
            </a>
          ))}
        </div>
      </aside>
    </div>
  )
}

export default Sidebar
