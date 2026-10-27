import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'

/**

/* ---------- Tokens ---------- */

export const FOCUS ='focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
export const SHADOW_L1 = 'shadow-[0_1px_2px_rgba(15,23,42,0.04),0_1px_1px_rgba(15,23,42,0.02)]'
export const SURFACE_L1 = `rounded-xl border border-slate-900/10 bg-white ${SHADOW_L1}`
export const DIVIDER = 'border-slate-900/[0.07]'


// Modern Typography Scale

export const TYPE_H1 = 'text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-slate-900'
export const TYPE_H2 ='text-xl sm:text-2xl font-semibold leading-snug tracking-tight text-slate-800'
export const TYPE_KPI ='text-2xl sm:text-3xl font-bold leading-none tracking-tight tabular-nums text-slate-900'
export const TYPE_TEXT ='text-base leading-7 text-slate-600'
export const TYPE_META ='text-sm leading-5 font-medium text-slate-500'


export const TONES = {
  blue: 'bg-blue-600/10 text-blue-700',
  amber: 'bg-[#FFF4E5] text-[#9A4D00]',
  slate: 'bg-slate-900/[0.06] text-slate-600',
}

// Chart colours — one source so bars and legend always match.
export const PAID_BAR = 'bg-blue-700'
export const PENDING_BAR = 'bg-[#292824]'

export const BUTTON_PRIMARY = `inline-flex h-11 items-center gap-2 rounded-lg bg-blue-950 px-4 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.06)] hover:bg-blue-900 ${FOCUS}`
export const BUTTON_SECONDARY = `inline-flex h-11 items-center gap-2 rounded-lg border border-slate-900/15 bg-white px-4 text-sm font-medium text-slate-900 ${SHADOW_L1} hover:bg-slate-50 ${FOCUS}`

/* ---------- Primitives ---------- */

// Reserves the exact space; only paints after the 100ms loader delay.
export const Skeleton = ({ visible, className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-md ${visible ? 'bg-slate-900/[0.06] motion-safe:animate-pulse' : ''} ${className}`}
  />
)

export const IconWell = ({ icon: Icon, tone, className = '' }) => (
  <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${TONES[tone]} ${className}`}>
    <Icon size={16} aria-hidden="true" />
  </span>
)

export const EmptyState = ({ icon, title, text, actionLabel, to }) => (
  <div className="flex min-h-56 flex-col items-start justify-center gap-2 p-4 sm:p-6">
    <IconWell icon={icon} tone="blue" className="mb-2 size-10" />
    <h3 className={`${TYPE_H2} text-slate-900`}>{title}</h3>
    <p className={`max-w-[60ch] ${TYPE_TEXT} text-slate-600`}>{text}</p>
    <Link to={to} className={`mt-2 ${BUTTON_PRIMARY}`}>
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
    className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b ${DIVIDER} bg-slate-50/70 px-4 py-4 sm:px-6`}
  >
    <h2 id={id} className={`${TYPE_H2} text-slate-900`}>
      {title}
    </h2>
    {hint && <p className={`${TYPE_META} text-slate-600`}>{hint}</p>}
  </div>
)