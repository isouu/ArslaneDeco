import CardsImages from '@/components/default/CardsImages'

const FinishPicker = ({ category, area, onUpdateArea, error }) => (
  <fieldset
    aria-invalid={Boolean(error)}
    aria-describedby={error ? `${category.id}-finish-error` : undefined}
  >
    <legend className="text-sm font-bold text-[var(--text)]">Choisissez votre finition</legend>
    <p className="mt-1 text-xs text-[var(--muted-text)]">
      Sélectionnez une ou plusieurs finitions.
    </p>
    <div className="mt-3 grid grid-cols-1 gap-3">
      {category.finishes.map((finish) => {
        const selectedFinishIds = area.finishIds || []
        const isSelected = selectedFinishIds.includes(finish.serviceId)
        const checkboxId = `${category.id}-${finish.serviceId}-finish`
        const isCheckboxOption = finish.presentation === 'checkbox'
        const toggleFinish = () => {
          const nextFinishIds = isSelected
            ? selectedFinishIds.filter((id) => id !== finish.serviceId)
            : [...selectedFinishIds, finish.serviceId]
          onUpdateArea(category.id, { finishIds: nextFinishIds })
        }

        return (
          <label
            key={finish.serviceId}
            htmlFor={checkboxId}
            className={isCheckboxOption
              ? `flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-[var(--moss)] motion-reduce:transition-none ${
                isSelected
                  ? 'border-[var(--primary)] bg-[var(--bg)]'
                  : 'border-[var(--surface-border)] bg-white hover:border-[var(--moss)] hover:bg-[var(--bg)]/60'
              }`
              : `group flex cursor-pointer flex-col overflow-hidden rounded-2xl border transition-colors motion-reduce:transition-none ${
                isSelected
                  ? 'border-[var(--primary)] bg-[var(--bg)] shadow-[0_0_0_2px_rgba(24,51,43,0.12)]'
                  : 'border-[var(--surface-border)] bg-white hover:border-[var(--moss)]'
              }`}
          >
            {isCheckboxOption ? (
              <>
                <input
                  id={checkboxId}
                  type="checkbox"
                  checked={isSelected}
                  aria-invalid={Boolean(error && !selectedFinishIds.length)}
                  data-focus-invalid={error && !selectedFinishIds.length ? 'true' : undefined}
                  onChange={toggleFinish}
                  className="mt-1 size-4 shrink-0 accent-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--moss)] focus-visible:ring-offset-2"
                />
                <span className="flex flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-1">
                  <span>
                    <span className="block text-sm font-semibold leading-5 text-[var(--primary)]">
                      {finish.name}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--muted-text)]">
                      {finish.description}
                    </span>
                  </span>
                  {finish.price && (
                    <span className="text-sm font-semibold text-[var(--primary)]">
                      {finish.price}
                    </span>
                  )}
                </span>
              </>
            ) : (
              <>
                <CardsImages serviceId={finish.serviceId} />
                <span className="flex flex-1 flex-col p-3">
                  <span className="text-sm font-bold leading-5 text-[var(--primary)]">
                    {finish.name}
                  </span>
                  <span className="mt-1 flex-1 text-xs leading-5 text-[var(--muted-text)]">
                    {finish.description}
                  </span>
                  {finish.price && (
                    <span className="mt-2 text-sm font-semibold text-[var(--primary)]">
                      {finish.price}
                    </span>
                  )}
                  <span className="mt-3 flex min-h-6 items-center gap-2">
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={isSelected}
                      aria-invalid={Boolean(error && !selectedFinishIds.length)}
                      data-focus-invalid={error && !selectedFinishIds.length ? 'true' : undefined}
                      onChange={toggleFinish}
                      className="size-4 shrink-0 accent-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--moss)] focus-visible:ring-offset-2"
                    />
                    <span className="text-xs font-semibold text-[var(--text)]">Sélectionner</span>
                  </span>
                </span>
              </>
            )}
          </label>
        )
      })}
    </div>
    {error && (
      <p id={`${category.id}-finish-error`} role="alert" className="mt-3 text-sm font-medium text-red-700">
        {error}
      </p>
    )}
  </fieldset>
)

export default FinishPicker
