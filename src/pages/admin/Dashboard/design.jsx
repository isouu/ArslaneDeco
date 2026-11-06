import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'

/*
  Palette : #001B48 · #02457A · #018ABE · #97CADB · #D6E8EE
  navy #001B48 | deep #02457A | blue #018ABE | sky #97CADB | mist #D6E8EE
*/

/* ---------- Tokens ---------- */

export const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#018ABE]'
export const SHADOW_L1 = 'shadow-[0_1px_3px_rgba(0,27,72,0.08),0_1px_2px_rgba(0,27,72,0.04)]'
export const SURFACE_L1 = `rounded-2xl border border-[#97CADB]/60 bg-white ${SHADOW_L1}`
export const DIVIDER = 'border-[#97CADB]/40'

// Typographie
export const TYPE_H1 = 'text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-[#001B48]'
export const TYPE_H2 = 'text-xl sm:text-2xl font-semibold leading-snug tracking-tight text-[#001B48]'
export const TYPE_KPI = 'text-2xl sm:text-3xl font-bold leading-none tracking-tight tabular-nums text-[#001B48]'
export const TYPE_TEXT = 'text-base leading-7 text-[#02457A]'
export const TYPE_META = 'text-sm leading-5 font-medium text-[#02457A]/80'

export const TONES = {
  blue: 'bg-[#D6E8EE] text-[#02457A] ring-1 ring-[#97CADB]',
  amber: 'bg-[#FFF4E5] text-[#9A4D00] ring-1 ring-amber-200',
  slate: 'bg-[#D6E8EE]/60 text-[#001B48] ring-1 ring-[#97CADB]/60',
}

// Couleurs du graphique : une seule source pour les barres et la légende.
export const PAID_BAR = 'bg-[#02457A]'
export const PENDING_BAR = 'bg-[#97CADB] border border-[#018ABE]'

// Bouton principal (bleu marine)
export const BUTTON_PRIMARY = `inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#001B48] px-5 text-sm font-semibold text-white shadow-md shadow-[#001B48]/20 transition-all hover:bg-[#02457A] active:scale-[0.98] ${FOCUS}`
// Bouton d'action attirant (orange) : « Créer une facture »
export const BUTTON_CTA = `inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F77F00] px-5 text-sm font-bold text-white shadow-md shadow-[#F77F00]/30 transition-all hover:bg-[#E06F00] hover:shadow-lg active:scale-[0.98] ${FOCUS}`
export const BUTTON_SECONDARY = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#97CADB] bg-white px-5 text-sm font-semibold text-[#001B48] transition-colors hover:border-[#018ABE] hover:bg-[#D6E8EE] ${FOCUS}`

/* ---------- Primitives ---------- */

// Réserve l'espace exact ; ne s'affiche qu'après le délai de 100 ms.
export const Skeleton = ({ visible, className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-md ${visible ? 'bg-[#97CADB]/30 motion-safe:animate-pulse' : ''} ${className}`}
  />
)

export const IconWell = ({ icon: Icon, tone = 'blue', className = '' }) => (
  <span
    className={`grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${TONES[tone] || TONES.blue} ${className}`}
  >
    <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
  </span>
)

export const EmptyState = ({ icon, title, text, actionLabel, to }) => (
  <div className="flex min-h-56 flex-col items-start justify-center gap-2 p-4 sm:p-6">
    <IconWell icon={icon} tone="blue" className="mb-2 size-12" />
    <h3 className={TYPE_H2}>{title}</h3>
    <p className={`max-w-[60ch] ${TYPE_TEXT}`}>{text}</p>
    <Link to={to} className={`mt-2 ${BUTTON_CTA}`}>
      <Plus size={16} aria-hidden="true" /> {actionLabel}
    </Link>
  </div>
)

export const Panel = ({ labelledBy, children }) => (
  <section aria-labelledby={labelledBy} className={`overflow-hidden ${SURFACE_L1}`}>
    {children}
  </section>
)

export const PanelHeader = ({ id, title, hint }) => (
  <div
    className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b ${DIVIDER} bg-gradient-to-r from-[#D6E8EE]/60 to-white px-4 py-4 sm:px-6`}
  >
    <h2 id={id} className={TYPE_H2}>
      {title}
    </h2>
    {hint && <p className={`${TYPE_META} rounded-full bg-[#D6E8EE] px-3 py-1 text-[#02457A]`}>{hint}</p>}
  </div>
)