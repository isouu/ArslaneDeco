import { Check } from 'lucide-react'
import { estimatorCategories, getEstimateLines } from '@/lib/estimatorCatalog'
import ExteriorCategory from './categories/ExteriorCategory'
import FloorsCategory from './categories/FloorsCategory'
import InteriorCategory from './categories/InteriorCategory'
import InteriorPlusCategory from './categories/InteriorPlusCategory'

const categoryComponents = {
  'interior-walls': InteriorCategory,
  'exterior-walls': ExteriorCategory,
  ceilings: InteriorPlusCategory,
  floors: FloorsCategory,
}

const currency = new Intl.NumberFormat('fr-DZ')
const arabicCurrency = new Intl.NumberFormat('ar-DZ')

const ProjectDetails = ({
  values,
  onChange,
  areas,
  onToggleCategory,
  onUpdateArea,
  showSelectionError = false,
  errors = {},
  mode = 'categories',
  showQuoteNotice = false,
  rooms = [],
  measurementMode = 'known',
  t = { project: {}, summary: {} },
}) => {
  const lines = getEstimateLines(areas, rooms)
  const estimatedTotalDA = lines.reduce((total, line) => total + (line.subtotalDA || 0), 0)
  const needsQuote = lines.some((line) => line.quoteRequired)
  const selectedCategories = estimatorCategories.filter((category) => (
    categoryComponents[category.id] && areas[category.id]
  ))

  return (
    <div className="space-y-7">
      {/* ÉTAPE CATÉGORIES */}
      {mode === 'categories' && (
        <section
          aria-describedby={showSelectionError && errors.categories ? 'categories-error' : undefined}
        >
          <div className="mb-5">
            <h2 className="text-xl font-bold text-[var(--primary)]">{t.project.categoryTitle || 'Que souhaitez-vous rénover ?'}</h2>
            <p className="mt-1 text-base leading-6 text-[var(--muted-text)]">
              {t.language === 'AR' ? 'اختر منطقة أو أكثر ثم حدّد التشطيب في الخطوة التالية.' : 'Touchez une ou plusieurs images pour choisir. Vous choisirez la finition à l’étape suivante.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {estimatorCategories.filter(({ id }) => categoryComponents[id]).map((category) => {
              const localizedCategory = t.catalog?.[category.id] || {}
              const categoryLabel = localizedCategory.label || category.label
              const categoryDescription = localizedCategory.description || category.description
              const isSelected = Boolean(areas[category.id])
              return (
                <button
                  key={category.id}
                  type="button"
                  data-category-toggle={category.id}
                  data-focus-invalid={showSelectionError && errors.categories ? 'true' : undefined}
                  aria-invalid={showSelectionError && Boolean(errors.categories)}
                  aria-pressed={isSelected}
                  aria-label={`${categoryLabel}, ${isSelected ? (t.language === 'AR' ? 'محدد' : 'choisi') : (t.language === 'AR' ? 'اختيار' : 'choisir')}`}
                  onClick={() => onToggleCategory(category.id)}
                  className={`group overflow-hidden rounded-2xl border-2 bg-white text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--moss)]/40 motion-reduce:transition-none ${
                    isSelected
                      ? 'border-[var(--primary)] shadow-[0_0_0_3px_rgba(24,51,43,0.15)]'
                      : 'border-[var(--surface-border)] hover:border-[var(--moss)] hover:shadow-md'
                  }`}
                >
                  {/* Image */}
                  <span className="relative block h-40 overflow-hidden bg-[var(--bg)] sm:h-44">
                    {category.image ? (
                      <img
                        src={category.image}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    ) : (
                      <span aria-hidden="true" className="grid size-full place-items-center bg-[var(--soft)]/40 text-[var(--primary)]">
                        <category.Icon size={48} />
                      </span>
                    )}
                    <span
                      className={`absolute right-3 top-3 grid size-9 place-items-center rounded-full border-2 ${
                        isSelected
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                          : 'border-white bg-white/90 text-transparent'
                      }`}
                    >
                      <Check size={18} strokeWidth={3} aria-hidden="true" />
                    </span>
                  </span>

                  {/* Nom sous l'image */}
                  <span className="block p-4">
                    <span className="block text-lg font-bold text-[var(--text)]">{categoryLabel}</span>
                    <span className="mt-1 block text-sm leading-5 text-[var(--muted-text)]">
                      {categoryDescription}
                    </span>
                    <span
                      className={`mt-3 inline-flex min-h-10 items-center rounded-full px-4 text-sm font-bold ${
                        isSelected
                          ? 'bg-[var(--primary)] text-white'
                          : 'border-2 border-[var(--surface-border)] text-[var(--primary)]'
                      }`}
                    >
                      {isSelected ? (t.project.selected || 'Choisi') + ' ✓' : (t.project.choose || 'Choisir')}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          {showSelectionError && errors.categories && (
            <p id="categories-error" role="alert" className="mt-4 text-sm font-medium text-red-700">
              {errors.categories || (t.validation?.category || 'Sélectionnez au moins une zone à rénover.')}
            </p>
          )}
        </section>
      )}

      {/* ÉTAPE FINITIONS */}
      {mode === 'finishes' && (
        <>
          {showQuoteNotice && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              {t.ui?.quoteNotice || 'La surface et le prix final seront confirmés ultérieurement après vérification de votre projet.'}
            </p>
          )}

          {selectedCategories.map((category) => {
            const CategoryPanel = categoryComponents[category.id]
            const categoryLines = lines.filter((line) => line.categoryId === category.id)
            const categorySubtotalDA = categoryLines.reduce(
              (total, line) => total + (line.subtotalDA || 0),
              0,
            )
            const categoryNeedsQuote = categoryLines.some((line) => line.quoteRequired)
            return (
              <CategoryPanel
                key={category.id}
                category={category}
                area={areas[category.id]}
                line={categoryLines.length ? {
                  subtotalDA: categoryNeedsQuote ? null : categorySubtotalDA,
                } : null}
                onUpdateArea={onUpdateArea}
                rooms={rooms}
                measurementMode={measurementMode}
                showSelectionError={showSelectionError}
                finishError={showSelectionError ? errors.finishes?.[category.id] : ''}
                mode="finishes"
                locale={t.language === 'AR' ? 'ar' : 'fr'}
              />
            )
          })}

          {lines.length > 0 && (
            <section aria-live="polite" className="rounded-2xl bg-[var(--primary)] p-5 text-white">
              <p className="text-sm font-medium text-white/75">{t.ui?.estimate || 'Estimation indicative'}</p>
              <p className="mt-1 text-2xl font-bold">
                {estimatedTotalDA > 0
                  ? `${(t.language === 'AR' ? arabicCurrency : currency).format(estimatedTotalDA)} ${t.ui?.currency || 'DA'}`
                  : (t.ui?.estimatedValue || 'À confirmer')}
              </p>
              {needsQuote ? (
                <p className="mt-2 text-sm leading-5 text-white/80">
                  {t.summary?.quoteHint || 'Certaines finitions nécessitent un devis. Ce montant n’est pas le prix final.'}
                </p>
              ) : (
                <p className="mt-2 text-sm text-white/80">
                  {t.ui?.estimateText || 'Montant indicatif calculé selon les tarifs du catalogue.'}
                </p>
              )}
            </section>
          )}

          <label htmlFor="projectDetails" className="block text-sm font-semibold text-[var(--text)]">
            {t.project.projectDescription || 'Décrivez votre projet'}
            <textarea
              id="projectDetails"
              name="projectDetails"
              value={values.projectDetails}
              onChange={onChange}
              rows={3}
              maxLength={5000}
              placeholder={t.project.projectDescriptionHint || 'Ajoutez une précision utile à votre demande…'}
              className="mt-2 w-full rounded-xl border border-[var(--surface-border)] bg-white px-3.5 py-3 text-sm leading-6 text-[var(--text)] outline-none transition placeholder:text-[#58625B] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20 motion-reduce:transition-none"
            />
          </label>
        </>
      )}
    </div>
  )
}

export default ProjectDetails