const currency = new Intl.NumberFormat('fr-DZ')

const CategoryHeader = ({ category, hint, line }) => (
  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--surface-border)] bg-[var(--bg)]/70 px-4 py-4 sm:px-5">
    <div className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-xl bg-white text-[var(--primary)] shadow-sm">
        <category.Icon size={20} aria-hidden="true" />
      </span>
      <div>
        <h3 className="font-bold text-[var(--primary)]">{category.label}</h3>
        <p className="mt-0.5 text-xs text-[var(--muted-text)]">{hint}</p>
      </div>
    </div>
    {line && (
      <span className="rounded-full bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-white">
        {line.subtotalDA !== null ? `${currency.format(line.subtotalDA)} DA` : 'Sur devis'}
      </span>
    )}
  </header>
)

export default CategoryHeader
