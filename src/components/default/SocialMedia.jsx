
import { FaWhatsapp, FaInstagram, FaTiktok } from 'react-icons/fa'

const defaultLinks = [
  {
    label: 'WhatsApp',
    href: 'https://wa.me/213775833692',
    icon: FaWhatsapp,
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    icon: FaInstagram,
  },
  {
    label: 'TikTok',
    href: 'https://www.tiktok.com/@arslane238?is_from_webapp=1&sender_device=pc&web_id=7210597929829052934',
    icon: FaTiktok,
  },
]

const sizes = {
  sm: {
    link: 'gap-2 py-1 pl-1 pr-3 text-[11px]',
    circle: 'h-6 w-6',
    icon: 12,
    title: 'text-[10px]',
  },
  md: {
    link: 'gap-2.5 py-1.5 pl-1.5 pr-4 text-xs',
    circle: 'h-8 w-8',
    icon: 16,
    title: 'text-xs',
  },
  lg: {
    link: 'gap-3 py-2 pl-2 pr-5 text-sm',
    circle: 'h-10 w-10',
    icon: 20,
    title: 'text-sm',
  },
}

const SocialMedia = ({
  links = defaultLinks,
  title = 'Suivez-nous',
  size = 'md',
  className = '',
}) => {
  const s = sizes[size] ?? sizes.md

  return (
    <div
      className={`flex w-full flex-col items-center gap-3 md:flex-row md:flex-nowrap md:items-center md:justify-center md:gap-4 lg:justify-start ${className}`}
    >
      {title && (
        <>
          <span
            className={`whitespace-nowrap font-semibold uppercase tracking-[0.2em] text-[#9B896D] ${s.title}`}
          >
            {title}
          </span>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-[#C4992C]/40 md:block"
          />
        </>
      )}

      <ul className="m-0 flex list-none flex-row flex-wrap items-center justify-center gap-2 p-0 md:flex-nowrap md:gap-2.5 lg:justify-start">
        {links.map(({ label, href, icon: Icon }) => (
          <li key={label} className="flex">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className={`group flex flex-row items-center whitespace-nowrap rounded-full border border-[#C4992C]/38 bg-[#FAF8F2] font-medium text-[#514536] shadow-[0_2px_8px_rgba(196,153,44,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C4992C] hover:bg-[#C4992C] hover:text-white hover:shadow-[0_6px_20px_rgba(196,153,44,0.22)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${s.link}`}
            >
              <span
                className={`flex shrink-0 items-center justify-center rounded-full border border-[#C4992C]/20 bg-white text-[#C4992C] transition-all duration-300 group-hover:border-white/30 group-hover:bg-white/15 group-hover:text-white ${s.circle}`}
              >
                <Icon size={s.icon} />
              </span>

              <span>{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default SocialMedia
