const currency = new Intl.NumberFormat('fr-DZ')
const arabicCurrency = new Intl.NumberFormat('ar-DZ')

const localizeCategoryLabel = (categoryId, locale, fallback) => {
  const labels = {
    'interior-walls': locale === 'ar' ? 'الديكور الداخلي' : 'Décoration intérieure',
    'exterior-walls': locale === 'ar' ? 'الديكور الخارجي' : 'Décoration extérieure',
    ceilings: locale === 'ar' ? 'الديكور الداخلي +' : 'Décoration intérieure +',
    floors: locale === 'ar' ? 'ديكور الأرضيات' : 'Décoration des sols',
  }

  return labels[categoryId] || fallback
}

const CategoryHeader = ({ category, hint, line, locale = 'fr' }) => (
  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--surface-border)] bg-[var(--bg)]/70 px-4 py-4 sm:px-5">
    <div className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-xl bg-white text-[var(--primary)] shadow-sm">
        <category.Icon size={20} aria-hidden="true" />
      </span>
      <div>
        <h3 className="font-bold text-[var(--primary)]">{localizeCategoryLabel(category.id, locale, category.label)}</h3>
        <p className="mt-0.5 text-xs text-[var(--muted-text)]">{hint}</p>
      </div>
    </div>
    {line && (
      <span className="rounded-full bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-white">
        {line.subtotalDA === 0
          ? (locale === 'ar' ? 'مضمن' : 'Inclus')
          : line.subtotalDA !== null
            ? `${(locale === 'ar' ? arabicCurrency : currency).format(line.subtotalDA)} ${locale === 'ar' ? 'دج' : 'DA'}`
            : (locale === 'ar' ? 'عند الطلب' : 'Sur devis')}
      </span>
    )}
  </header>
)

export default CategoryHeader
