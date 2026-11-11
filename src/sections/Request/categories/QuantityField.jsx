import { Info } from 'lucide-react'
import { estimateLimits, isValidEstimateMeasurement } from '@/lib/estimatorCatalog'

const QuantityField = ({ category, area, onUpdateArea, showSelectionError, locale = 'fr' }) => {
  const isArabic = locale === 'ar'
  const hasSurface = area.surfaceSqm !== '' && area.surfaceSqm != null
  const hasRoomCount = area.roomCount !== '' && area.roomCount != null
  const surfaceValid = !hasSurface || isValidEstimateMeasurement('sqm', area.surfaceSqm)
  const roomCountValid = !hasRoomCount || isValidEstimateMeasurement('rooms', area.roomCount)
  const isValid = (hasSurface || hasRoomCount) && surfaceValid && roomCountValid
  const surfaceInvalid = hasSurface ? !surfaceValid : !hasRoomCount && area.measurementType === 'sqm'
  const roomCountInvalid = hasRoomCount ? !roomCountValid : !hasSurface && area.measurementType === 'rooms'
  const errorId = `${category.id}-quantity-error`
  const updateMeasurement = (measurementType, value) => {
    onUpdateArea(category.id, {
      measurementType,
      [measurementType === 'sqm' ? 'surfaceSqm' : 'roomCount']: value,
    })
  }

  return (
    <fieldset className="rounded-2xl border border-[var(--surface-border)] bg-[var(--bg)]/60 p-4">
      <legend className="text-sm font-semibold text-[var(--text)]">{isArabic ? 'حدد الكمية' : 'Indiquez une quantité'}</legend>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label htmlFor={`${category.id}-surface`} className="block text-sm font-semibold text-[var(--text)]">
          {isArabic ? 'المساحة (م²)' : 'Surface (m²)'}
          <input
            id={`${category.id}-surface`}
            data-quantity-category={category.id}
            data-focus-invalid={showSelectionError && surfaceInvalid ? 'true' : undefined}
            type="number"
            min={estimateLimits.surfaceSqmMin}
            max={estimateLimits.surfaceSqmMax}
            step="any"
            inputMode="decimal"
            value={area.surfaceSqm}
            onChange={(event) => updateMeasurement('sqm', event.target.value)}
            aria-invalid={showSelectionError && surfaceInvalid}
            aria-describedby={showSelectionError && surfaceInvalid ? errorId : undefined}
            placeholder={isArabic ? 'مثال: 45' : 'Ex. 45'}
            className={`h-12 w-full rounded-xl border bg-white px-3.5 pr-14 text-sm font-medium text-[var(--text)] shadow-sm outline-none transition placeholder:font-normal placeholder:text-[var(--muted-text)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20 motion-reduce:transition-none ${
              showSelectionError && surfaceInvalid
                ? 'border-red-500'
                : 'border-[var(--surface-border)]'
            }`}
          />
        </label>
        <label htmlFor={`${category.id}-rooms`} className="block text-sm font-semibold text-[var(--text)]">
          {isArabic ? 'عدد الغرف' : 'Nombre de pièces'}
          <input
            id={`${category.id}-rooms`}
            data-focus-invalid={showSelectionError && roomCountInvalid ? 'true' : undefined}
            type="number"
            min={estimateLimits.roomCountMin}
            max={estimateLimits.roomCountMax}
            step="1"
            inputMode="numeric"
            value={area.roomCount}
            onChange={(event) => updateMeasurement('rooms', event.target.value)}
            aria-invalid={showSelectionError && roomCountInvalid}
            aria-describedby={showSelectionError && roomCountInvalid ? errorId : undefined}
            placeholder={isArabic ? 'مثال: 3' : 'Ex. 3'}
            className={`mt-2 h-12 w-full rounded-xl border bg-white px-3.5 text-sm font-medium text-[var(--text)] shadow-sm outline-none transition placeholder:font-normal placeholder:text-[var(--muted-text)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20 motion-reduce:transition-none ${
              showSelectionError && roomCountInvalid
                ? 'border-red-500'
                : 'border-[var(--surface-border)]'
            }`}
          />
        </label>
      </div>
      {showSelectionError && !isValid && (
        <p id={errorId} role="alert" className="mt-2 text-xs font-medium text-red-700">
          {hasSurface && !surfaceValid
            ? (isArabic
              ? `أدخل مساحة أكبر من 0 وأقل من أو تساوي ${estimateLimits.surfaceSqmMax} م².`
              : `Indiquez une surface supérieure à 0 et inférieure ou égale à ${estimateLimits.surfaceSqmMax} m².`)
            : hasRoomCount && !roomCountValid
              ? (isArabic
                ? `أدخل عدد صحيح بين ${estimateLimits.roomCountMin} و ${estimateLimits.roomCountMax} غرفة.`
                : `Indiquez un nombre entier entre ${estimateLimits.roomCountMin} et ${estimateLimits.roomCountMax} pièces.`)
              : (isArabic ? 'أدخل المساحة بالمتر المربع أو عدد الغرف أو الاثنين.' : 'Indiquez une surface en m², un nombre de pièces, ou les deux.')}
        </p>
      )}
      {hasRoomCount && !hasSurface && (
        <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-[var(--muted-text)]">
          <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          {isArabic ? 'لا يسمح عدد الغرف بحساب المساحة: سيتم تأكيد المبلغ لاحقًا في العرض.' : 'Le nombre de pièces ne permet pas de calculer une surface : le montant sera confirmé par devis.'}
        </p>
      )}
    </fieldset>
  )
}

export default QuantityField
