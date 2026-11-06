import { Link } from 'react-router-dom'
import { useState } from 'react'
import { ArrowUpRight, ChevronRight, ClipboardList, Clock, FileText, Plus, Wallet } from 'lucide-react'
import {
  BUTTON_CTA,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  DIVIDER,
  EmptyState,
  FOCUS,
  IconWell,
  PAID_BAR,
  PENDING_BAR,
  Panel,
  PanelHeader,
  Skeleton,
  TYPE_H1,
  TYPE_KPI,
  TYPE_META,
  TYPE_TEXT,
} from './design'
import { compact, formatDA, formatDay, niceMax, plural, useDashboardData } from './Logic'

/*
  Palette : #001B48 · #02457A · #018ABE · #97CADB · #D6E8EE
*/

/* ---------- Header ---------- */

const DashboardHeader = () => {
  const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

  return (
    <header className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#001B48] via-[#02457A] to-[#018ABE] p-6 text-white shadow-lg shadow-[#001B48]/20 sm:p-8">
      <div>
        <h1 className={`${TYPE_H1} !text-white`}>Tableau de bord</h1>
        <p className={`mt-1 ${TYPE_TEXT} !text-[#D6E8EE]`}>Voici l’activité de votre atelier au {today}.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/admin/requests" className={`${BUTTON_SECONDARY} !border-white/30 !bg-white/10 !text-white hover:!bg-white/20 hover:!border-white/50`}>
          Voir les demandes
        </Link>
        <Link to="/admin/invoices/new" className={BUTTON_CTA}>
          <Plus size={16} aria-hidden="true" /> Créer une facture
        </Link>
      </div>
    </header>
  )
}

/* ---------- Error banner ---------- */

const ErrorBanner = ({ error, onRetry }) => {
  const [copied, setCopied] = useState(false)

  const copyDetails = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify({ route: '/admin', at: error?.at, message: error?.message }, null, 2),
      )
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-600/20 bg-red-50 px-4 py-4 sm:px-6"
    >
      <p className={`max-w-[60ch] ${TYPE_TEXT} text-red-900`}>
        Nous n’avons pas pu charger vos indicateurs. Vérifiez votre connexion puis réessayez.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRetry}
          className={BUTTON_PRIMARY}
        >
          Réessayer
        </button>
        <button
          type="button"
          onClick={copyDetails}
          className={`h-11 rounded-xl border border-red-600/25 bg-white px-4 text-sm font-medium text-red-900 hover:bg-red-100 ${FOCUS}`}
        >
          {copied ? 'Détails copiés' : 'Copier les détails'}
        </button>
        <span role="status" className="sr-only">
          {copied ? 'Détails copiés dans le presse-papiers' : ''}
        </span>
      </div>
    </div>
  )
}

/* ---------- KPI tile ---------- */

const KpiTile = ({ label, value, sub, progress, icon, tone, link, isLoading, showSkeleton, highlight = false }) => (
  <Link
    to={link}
    className={`group flex h-full min-h-[152px] flex-col justify-between gap-4 rounded-2xl border p-4 shadow-sm transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:border-[#018ABE] hover:shadow-lg hover:shadow-[#001B48]/10 sm:p-6 ${FOCUS} ${
      highlight
        ? 'border-[#018ABE]/50 bg-gradient-to-br from-white via-[#D6E8EE]/60 to-[#97CADB]/50'
        : 'border-[#97CADB]/60 bg-white hover:bg-gradient-to-br hover:from-white hover:to-[#D6E8EE]/60'
    }`}
  >
    <span className="flex items-start justify-between">
      <IconWell icon={icon} tone={tone} />
      <ArrowUpRight
        size={16}
        aria-hidden="true"
        className="text-[#018ABE] transition-colors duration-200 group-hover:text-[#001B48]"
      />
    </span>

    <span className="block">
      <span className={`block ${TYPE_TEXT} text-[#02457A]`}>{label}</span>
      {isLoading ? (
        <>
          <Skeleton visible={showSkeleton} className="mt-2 h-7 w-2/3" />
          <Skeleton visible={showSkeleton} className="mt-2 h-4 w-1/2" />
        </>
      ) : (
        <>
          <span className={`mt-1 block break-words ${TYPE_KPI} text-[#001B48]`}>{value ?? '—'}</span>
          {progress !== undefined && (
            <span aria-hidden="true" className="mt-3 block h-1.5 overflow-hidden rounded-full bg-[#D6E8EE]">
              <span className="block h-full rounded-full bg-[#018ABE]" style={{ width: `${progress}%` }} />
            </span>
          )}
          {sub && <span className={`mt-2 block ${TYPE_META} text-[#02457A]`}>{sub}</span>}
        </>
      )}
    </span>
  </Link>
)

/* ---------- KPI strip ---------- */

const KpiStrip = ({ summary, isLoading, showSkeleton }) => {
  const stats = [
    {
      label: 'Demandes de devis',
      icon: ClipboardList,
      tone: 'blue',
      link: '/admin/requests',
      highlight: true,
      value: summary?.requestCount.toLocaleString('fr-FR'),
      sub: summary && `${summary.requestsThisMonth} ce mois-ci`,
    },
    {
      label: 'Factures',
      icon: FileText,
      tone: 'blue',
      link: '/admin/invoices',
      value: summary?.invoiceCount.toLocaleString('fr-FR'),
      sub: summary && `${summary.invoicesThisMonth} ce mois-ci`,
    },
    {
      label: 'Total facturé',
      icon: Wallet,
      tone: 'blue',
      link: '/admin/invoices',
      value: summary && formatDA(summary.invoicedTotal),
      progress: summary ? summary.collectionRate : undefined,
      sub: summary && `${summary.collectionRate} % encaissé`,
    },
    {
      label: 'Reste à payer',
      icon: Clock,
      tone: 'amber',
      link: '/admin/invoices',
      value: summary && formatDA(summary.unpaidTotal),
      sub:
        summary &&
        (summary.unpaidCount > 0
          ? `${plural(summary.unpaidCount, 'facture', 'factures')} en attente`
          : 'Tout est encaissé'),
    },
  ]

  return (
    <section aria-label="Indicateurs clés">
      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4" aria-busy={isLoading}>
        {stats.map((stat) => (
          <li key={stat.label}>
            <KpiTile {...stat} isLoading={isLoading} showSkeleton={showSkeleton} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------- Chart ---------- */

const MonthlyChart = ({ months }) => {
  const max = niceMax(Math.max(...months.map((month) => month.paid + month.unpaid), 1))
  const ticks = [0, max / 2, max]
  const lastIndex = months.length - 1

  const tooltipAlign = (index) =>
    index < 2 ? 'left-0' : index >= lastIndex - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'

  return (
    <div className="p-4 sm:p-6">
      <div className={`mb-4 flex flex-wrap gap-x-6 gap-y-1 ${TYPE_META} text-[#02457A]`}>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className={`size-3 rounded-sm ${PAID_BAR}`} /> Encaissé
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className={`size-3 rounded-sm ${PENDING_BAR}`} /> En attente
        </span>
      </div>

      <div className="flex gap-3 pt-2">
        <div aria-hidden="true" className="relative h-52 w-10 shrink-0">
          {ticks.map((tick) => (
            <span
              key={tick}
              className={`absolute right-0 translate-y-1/2 ${TYPE_META} tabular-nums text-[#02457A]/70`}
              style={{ bottom: `${(tick / max) * 100}%` }}
            >
              {tick === 0 ? '0' : compact.format(tick)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-52">
            {ticks.map((tick) => (
              <div
                key={tick}
                aria-hidden="true"
                className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-[#02457A]/30' : 'border-dashed border-[#97CADB]'}`}
                style={{ bottom: `${(tick / max) * 100}%` }}
              />
            ))}

            <div className="relative flex h-full items-end gap-2 sm:gap-3">
              {months.map((month, index) => {
                const total = month.paid + month.unpaid
                const percent = (total / max) * 100
                return (
                  <div
                    key={month.key}
                    role="img"
                    tabIndex={0}
                    aria-label={`${month.long} : encaissé ${formatDA(month.paid)}, en attente ${formatDA(month.unpaid)}`}
                    className={`group relative flex h-full flex-1 items-end justify-center rounded-t-lg transition-colors hover:bg-[#D6E8EE]/60 ${FOCUS}`}
                  >
                    <div className="flex w-full max-w-10 flex-col justify-end" style={{ height: `${percent}%` }}>
                      {month.unpaid > 0 && (
                        <div
                          className={`rounded-t-md ${PENDING_BAR}`}
                          style={{ height: `${(month.unpaid / total) * 100}%` }}
                        />
                      )}
                      {month.paid > 0 && (
                        <div
                          className={`${PAID_BAR} ${month.unpaid === 0 ? 'rounded-t-md' : ''}`}
                          style={{ height: `${(month.paid / total) * 100}%` }}
                        />
                      )}
                    </div>

                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-10 w-max rounded-xl border border-[#97CADB] bg-white px-3 py-2 opacity-0 shadow-lg shadow-[#001B48]/10 transition-opacity duration-150 ease-out motion-reduce:transition-none group-hover:opacity-100 group-focus-visible:opacity-100 ${tooltipAlign(index)}`}
                      style={{ bottom: `calc(${Math.min(percent, 65)}% + 8px)` }}
                    >
                      <p className={`${TYPE_META} font-semibold capitalize text-[#001B48]`}>{month.long}</p>
                      <p className={`mt-1 ${TYPE_META} text-[#02457A]`}>
                        Encaissé · <span className="font-semibold text-[#001B48]">{formatDA(month.paid)}</span>
                      </p>
                      <p className={`${TYPE_META} text-[#02457A]`}>
                        En attente · <span className="font-semibold text-[#001B48]">{formatDA(month.unpaid)}</span>
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div aria-hidden="true" className="mt-2 flex gap-2 sm:gap-3">
            {months.map((month, index) => (
              <span
                key={month.key}
                className={`flex-1 text-center capitalize ${TYPE_META} ${
                  index === lastIndex ? 'font-bold text-[#001B48]' : 'text-[#02457A]'
                }`}
              >
                {month.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Chart panel ---------- */

const ChartPanel = ({ summary, isLoading, showSkeleton }) => (
  <Panel labelledBy="chart-title">
    <PanelHeader
      id="chart-title"
      title="Facturation des 6 derniers mois"
      hint={summary?.chartHasData ? `Total : ${formatDA(summary.periodTotal)}` : undefined}
    />
    {isLoading ? (
      <div className="p-4 sm:p-6" aria-hidden="true">
        <Skeleton visible={showSkeleton} className="mb-4 h-4 w-40" />
        <Skeleton visible={showSkeleton} className="h-52 w-full" />
        <Skeleton visible={showSkeleton} className="mt-2 h-4 w-full" />
      </div>
    ) : summary?.chartHasData ? (
      <MonthlyChart months={summary.months} />
    ) : summary ? (
      <EmptyState
        icon={FileText}
        title="Aucune facture sur cette période"
        text="Créez une facture pour suivre ce que vous facturez et ce qui reste à encaisser."
        actionLabel="Créer une facture"
        to="/admin/invoices/new"
      />
    ) : (
      <p className={`p-4 sm:p-6 ${TYPE_TEXT} text-[#02457A]`}>Le graphique n’est pas disponible pour le moment.</p>
    )}
  </Panel>
)

/* ---------- Recent activity ---------- */

const ActivityRow = ({ item }) => (
  <li className={`border-b ${DIVIDER} last:border-b-0`}>
    <Link
      to={item.to}
      className={`group flex min-h-16 items-center gap-4 px-4 py-2 transition-colors hover:bg-[#D6E8EE]/50 sm:px-6 ${FOCUS}`}
    >
      <IconWell
        icon={item.kind === 'invoice' ? FileText : ClipboardList}
        tone={item.kind === 'invoice' ? 'blue' : 'slate'}
      />
      <span className="min-w-0 flex-1">
        <span className={`block truncate ${TYPE_TEXT} font-semibold text-[#001B48]`}>
          {item.title}
          {item.who && <span className="font-normal text-[#02457A]"> · {item.who}</span>}
        </span>
        <span className={`flex items-center gap-1 ${TYPE_META} text-[#02457A]`}>
          {formatDay(item.date)}
          {item.kind === 'invoice' && (
            <>
              <span aria-hidden="true">·</span>
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${item.paid ? 'bg-emerald-600' : 'bg-amber-500'}`}
              />
              <span className={item.paid ? 'text-emerald-700' : 'text-amber-700'}>
                {item.paid ? 'Payée' : 'À payer'}
              </span>
            </>
          )}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {item.kind === 'invoice' && (
          <span className={`${TYPE_TEXT} font-semibold tabular-nums text-[#001B48]`}>{formatDA(item.amount)}</span>
        )}
        <ChevronRight
          size={16}
          aria-hidden="true"
          className="text-[#97CADB] transition-transform group-hover:translate-x-0.5 group-hover:text-[#018ABE]"
        />
      </span>
    </Link>
  </li>
)

const ActivitySkeleton = ({ showSkeleton }) => (
  <ul aria-hidden="true">
    {Array.from({ length: 5 }, (_, index) => (
      <li
        key={index}
        className={`flex min-h-16 items-center gap-4 border-b ${DIVIDER} px-4 py-2 last:border-b-0 sm:px-6`}
      >
        <Skeleton visible={showSkeleton} className="size-8 shrink-0" />
        <div className="w-full space-y-2">
          <Skeleton visible={showSkeleton} className="h-4 w-1/2" />
          <Skeleton visible={showSkeleton} className="h-3 w-1/3" />
        </div>
        <Skeleton visible={showSkeleton} className="h-4 w-16" />
      </li>
    ))}
  </ul>
)

const ActivityPanel = ({ summary, isLoading, showSkeleton }) => (
  <Panel labelledBy="activity-title">
    <PanelHeader id="activity-title" title="Activité récente" />
    {isLoading ? (
      <ActivitySkeleton showSkeleton={showSkeleton} />
    ) : summary && summary.activity.length > 0 ? (
      <ul>
        {summary.activity.map((item) => (
          <ActivityRow key={item.key} item={item} />
        ))}
      </ul>
    ) : summary ? (
      <EmptyState
        icon={ClipboardList}
        title="Aucune activité pour le moment"
        text="Vos nouvelles demandes de devis et vos factures apparaîtront ici."
        actionLabel="Créer une facture"
        to="/admin/invoices/new"
      />
    ) : (
      <p className={`p-4 sm:p-6 ${TYPE_TEXT} text-[#02457A]`}>L’activité n’est pas disponible pour le moment.</p>
    )}
  </Panel>
)

/* ---------- Page ---------- */

const Dashboard = () => {
  const { summary, isLoading, showSkeleton, error, retry } = useDashboardData()
  const state = { summary, isLoading, showSkeleton }

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-8 text-[#001B48]">
      <DashboardHeader />

      {error && <ErrorBanner error={error} onRetry={retry} />}

      <KpiStrip {...state} />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ChartPanel {...state} />
        </div>
        <div className="lg:col-span-2">
          <ActivityPanel {...state} />
        </div>
      </div>
    </div>
  )
}

export default Dashboard