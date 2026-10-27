import { Check } from 'lucide-react'
import { estimatorCategories, getEstimateLines, propertyTypes } from '@/lib/estimatorCatalog'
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

const ProjectDetails = ({
  values,
  onChange,
  areas,
  onToggleCategory,
  onUpdateArea,
  showSelectionError = false,
  errors = {},
  mode = 'quantities',
  showQuoteNotice = false,
}) => {
  const lines = getEstimateLines(areas)
  const estimatedTotalDA = lines.reduce((total, line) => total + (line.subtotalDA || 0), 0)
  const needsQuote = lines.some((line) => line.quoteRequired)
  const selectedCategories = estimatorCategories.filter((category) => (
    categoryComponents[category.id] && areas[category.id]
  ))

  return (
    <div className="space-y-7">
      {mode === 'finishes' && showQuoteNotice && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          La surface et le prix final seront confirmés ultérieurement après vérification de votre projet.
        </p>
      )}
      {mode === 'quantities' && (
        <>
      <fieldset
        aria-describedby={showSelectionError && errors.propertyType ? 'property-type-error' : undefined}
        aria-invalid={showSelectionError && Boolean(errors.propertyType)}
        className="rounded-2xl border border-[var(--surface-border)] bg-white p-4 sm:p-5"
      >
        <legend className="text-lg font-bold text-[var(--primary)]">Quel est votre type de bien ?</legend>
        <p className="mt-1 text-sm leading-6 text-[var(--muted-text)]">Choisissez une seule réponse.</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {propertyTypes.map((propertyType) => (
            <label
              key={propertyType.value}
              className={`relative flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition motion-reduce:transition-none ${
                values.propertyType === propertyType.value
                  ? 'border-[var(--primary)] bg-[var(--bg)] text-[var(--primary)] shadow-[0_0_0_2px_rgba(24,51,43,0.1)]'
                  : 'border-[var(--surface-border)] text-[var(--text)] hover:border-[var(--moss)]'
              }`}
            >
              <input
                type="radio"
                name="propertyType"
                value={propertyType.value}
                required
                data-focus-invalid={showSelectionError && errors.propertyType ? 'true' : undefined}
                checked={values.propertyType === propertyType.value}
                onChange={onChange}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none grid size-5 shrink-0 place-items-center rounded-full border ${
                  values.propertyType === propertyType.value
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                    : 'border-[var(--surface-border)] bg-white'
                }`}
              >
                {values.propertyType === propertyType.value && <Check size={13} strokeWidth={3} />}
              </span>
              {propertyType.label}
              <span className={`ml-auto text-xs font-bold ${
                values.propertyType === propertyType.value ? 'text-[var(--primary)]' : 'text-[var(--muted-text)]'
              }`}>
                {values.propertyType === propertyType.value ? 'Choisi' : ''}
              </span>
              <span className="pointer-events-none absolute inset-0 rounded-xl peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--moss)] peer-focus-visible:ring-offset-2" />
            </label>
          ))}
        </div>
        {showSelectionError && errors.propertyType && (
          <p id="property-type-error" role="alert" className="mt-3 text-sm font-medium text-red-700">
            {errors.propertyType}
          </p>
        )}
      </fieldset>

      <section
        aria-describedby={showSelectionError && errors.categories ? 'categories-error' : undefined}
        className="rounded-2xl border border-[var(--surface-border)] bg-white p-4 sm:p-5"
      >
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[var(--primary)]">Que souhaitez-vous rénover ?</h2>
          <p className="mt-1 text-sm leading-6 text-[var(--muted-text)]">
            Sélectionnez une ou plusieurs zones à configurer.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {estimatorCategories.filter(({ id }) => categoryComponents[id]).map((category) => {
            const isSelected = Boolean(areas[category.id])
            return (
              <button
                key={category.id}
                type="button"
                data-category-toggle={category.id}
                data-focus-invalid={showSelectionError && errors.categories ? 'true' : undefined}
                aria-pressed={isSelected}
                aria-label={`${category.label}, ${isSelected ? 'choisi' : 'choisir'}`}
                onClick={() => onToggleCategory(category.id)}
                className={`group min-h-12 overflow-hidden rounded-2xl border bg-white text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--moss)] focus-visible:ring-offset-2 motion-reduce:transition-none ${
                  isSelected
                    ? 'border-[var(--primary)] shadow-[0_0_0_2px_rgba(24,51,43,0.12)]'
                    : 'border-[var(--surface-border)] hover:border-[var(--moss)] hover:shadow-md'
                }`}
              >
                <span className="relative block h-28 overflow-hidden bg-[var(--bg)] sm:h-32">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  ) : (
                    <span aria-hidden="true" className="block size-full bg-[var(--soft)]/40" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                  <span className="absolute left-3 top-3 grid size-10 place-items-center rounded-xl bg-white/95 text-[var(--primary)] shadow-sm">
                    <category.Icon size={20} aria-hidden="true" />
                  </span>
                  <span className={`absolute right-3 top-3 grid size-8 place-items-center rounded-full border ${
                    isSelected
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                      : 'border-white/90 bg-white/90 text-transparent'
                  }`}>
                    <Check size={17} strokeWidth={3} aria-hidden="true" />
                  </span>
                </span>
                <span className="flex min-h-20 items-start justify-between gap-3 p-3.5">
                  <span>
                    <span className="block font-semibold text-[var(--text)]">{category.label}</span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--muted-text)]">
                      {category.description}
                    </span>
                  </span>
                  <span className={`mt-0.5 shrink-0 text-xs font-bold uppercase tracking-wide ${
                    isSelected ? 'text-[var(--moss)]' : 'text-[var(--muted-text)]'
                  }`}>
                    {isSelected ? 'Choisi' : 'Choisir'}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        {showSelectionError && errors.categories && (
          <p id="categories-error" role="alert" className="mt-3 text-sm font-medium text-red-700">
            {errors.categories}
          </p>
        )}
      </section>
        </>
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
            showSelectionError={showSelectionError}
            finishError={showSelectionError ? errors.finishes?.[category.id] : ''}
            mode={mode}
          />
        )
      })}

      {mode === 'finishes' && lines.length > 0 && (
        <section aria-live="polite" className="rounded-2xl bg-[var(--primary)] p-5 text-white">
          <p className="text-sm font-medium text-white/75">Estimation indicative</p>
          <p className="mt-1 text-2xl font-bold">
            {estimatedTotalDA > 0 ? `${currency.format(estimatedTotalDA)} DA` : 'À confirmer'}
          </p>
          {needsQuote ? (
            <p className="mt-2 text-sm leading-5 text-white/80">
              Certaines finitions nécessitent un devis. Ce montant n’est pas le prix final.
            </p>
          ) : (
            <p className="mt-2 text-sm text-white/80">
              Montant indicatif calculé selon les tarifs du catalogue.
            </p>
          )}
        </section>
      )}

      {mode === 'finishes' && (
      <label htmlFor="projectDetails" className="block text-sm font-semibold text-[var(--text)]">
        Précisions sur le projet <span className="font-normal text-[var(--muted-text)]">(facultatif)</span>
        <textarea
          id="projectDetails"
          name="projectDetails"
          value={values.projectDetails}
          onChange={onChange}
          rows={3}
          maxLength={5000}
          placeholder="Ajoutez une précision utile à votre demande…"
          className="mt-2 w-full rounded-xl border border-[var(--surface-border)] bg-white px-3.5 py-3 text-sm leading-6 text-[var(--text)] outline-none transition placeholder:text-[#58625B] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20 motion-reduce:transition-none"
        />
      </label>
      )}

    </div>
  )
}

export default ProjectDetails
