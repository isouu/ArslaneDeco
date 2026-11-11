import CardsImages from '@/components/default/CardsImages'
import { normalizeSelectedFinishIds } from '@/lib/estimatorCatalog'
import { getLocalizedFinishName, getTranslations } from '@/lib/translations'

const FinishPicker = ({ category, area, onUpdateArea, error, rooms = [], measurementMode = 'known', locale = 'fr' }) => {
  const isArabic = locale === 'ar'
  const text = getTranslations(locale)
  const orderedFinishes = category.finishes.filter((finish) => finish.serviceId !== 'fourniture')
  const errorMessage = typeof error === 'string' ? error : error?.message
  const finishErrorId = `${category.id}-finish-error`

  const getFinishText = (finish) => text.catalog?.finishes?.[finish.serviceId] || {}
  const getFinishName = (finish) => getLocalizedFinishName(
    locale,
    finish.serviceId,
    finish.technicalName || finish.name,
  )
  const localizedPrice = (price) => {
    if (!price || !isArabic) return price
    return price
      .replace(/À partir de/gi, text.ui.priceFrom)
      .replace(/DA/g, text.ui.currency)
      .replace(/fourniture et pose/gi, text.project.supply)
      .replace(/Selon devis final du peintre/gi, 'حسب عرض السعر النهائي')
  }

  return (
    <fieldset
      aria-invalid={Boolean(error)}
      aria-describedby={error?.type === 'finish' || typeof error === 'string' ? finishErrorId : undefined}
    >
      <legend className="text-sm font-bold text-[var(--text)]">
        {category.id === 'ceilings'
          ? (isArabic ? 'اختر التشطيب الدكوري' : 'Choisissez votre finition décorative')
          : text.project.finishTitle}
      </legend>
      <p className="mt-1 text-xs text-[var(--muted-text)]">
        {text.project.finishHint}
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3">
        {orderedFinishes.map((finish) => {
          const selectedFinishIds = area.finishIds || []
          const isSelected = selectedFinishIds.includes(finish.serviceId)
          const selectedRoomIds = area.finishRoomIds?.[finish.serviceId] || []
          const checkboxId = `${category.id}-${finish.serviceId}-finish`
          const toggleFinish = () => {
            const nextFinishIds = isSelected
              ? selectedFinishIds.filter((id) => id !== finish.serviceId)
              : [...selectedFinishIds, finish.serviceId]
            const finishRoomIds = { ...(area.finishRoomIds || {}) }
            if (isSelected) delete finishRoomIds[finish.serviceId]
            onUpdateArea(category.id, {
              finishIds: normalizeSelectedFinishIds(nextFinishIds, category.id),
              finishRoomIds,
            })
          }

          return (
            <article
              key={finish.serviceId}
              className={`group flex flex-col overflow-hidden rounded-2xl border transition-colors motion-reduce:transition-none ${
                isSelected
                  ? 'border-[var(--primary)] bg-[var(--bg)] shadow-[0_0_0_2px_rgba(24,51,43,0.12)]'
                  : 'border-[var(--surface-border)] bg-white hover:border-[var(--moss)]'
              }`}
            >
              <div className="flex flex-1 flex-col">
                <CardsImages serviceId={finish.serviceId} />
                <div className="flex min-h-12 items-center justify-between gap-3 bg-[#725B35] px-3 py-2.5 text-white">
                  <label htmlFor={checkboxId} className="min-w-0 flex-1 cursor-pointer text-sm font-bold leading-5">
                    {isArabic ? getFinishName(finish) : getFinishText(finish).name || finish.displayName || finish.name}
                  </label>
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={isSelected}
                    aria-label={`${text.buttons.select}: ${isArabic ? getFinishName(finish) : getFinishText(finish).name || finish.displayName || finish.name}`}
                    aria-invalid={Boolean(error && typeof error === 'object' && error.type === 'finish' && !selectedFinishIds.length)}
                    data-focus-invalid={error?.type === 'finish' && !selectedFinishIds.length ? 'true' : undefined}
                    onChange={toggleFinish}
                    className="size-5 shrink-0 accent-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#725B35]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <span className="mt-1 flex-1 text-xs leading-5 text-[var(--muted-text)]">
                    {getFinishText(finish).description || finish.description}
                  </span>
                  {finish.price && (
                    <span className="mt-2 text-sm font-semibold text-[var(--primary)]">
                      {localizedPrice(finish.price)}
                    </span>
                  )}
                </div>
              </div>
              {isSelected && measurementMode === 'known' && (
                <fieldset
                  className="border-t border-[var(--surface-border)] px-3 py-3"
                  aria-invalid={error?.type === 'room' && error.finishId === finish.serviceId}
                  aria-describedby={error?.type === 'room' && error.finishId === finish.serviceId ? `${category.id}-${finish.serviceId}-room-error` : undefined}
                >
                  <legend className="px-1 text-sm font-bold text-[#725B35]">
                    {text.project.roomSelectionTitle}
                  </legend>
                  <p className="mb-3 text-xs leading-5 text-[var(--muted-text)]">{text.project.roomSelectionHint}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {rooms.map((room, index) => {
                      const roomId = `${category.id}-${finish.serviceId}-${room.id}`
                      const isRoomSelected = selectedRoomIds.includes(room.id)
                      const roomName = isArabic
                        ? `${{
                            chambre: 'غرفة',
                            salon: 'صالة',
                            cuisine: 'مطبخ',
                            'salle-de-bain': 'حمام',
                            autre: 'أخرى',
                          }[room.type] || 'أخرى'} ${rooms.slice(0, index + 1).filter((entry) => entry.type === room.type).length}`
                        : room.name
                      const hasSurface = room.surfaceSqm !== '' && room.surfaceSqm != null
                      return (
                        <label
                          key={room.id}
                          htmlFor={roomId}
                          className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border-2 px-3 py-2 text-sm transition-colors ${
                            isRoomSelected
                                ? 'border-[#947A4A] bg-[#F7F2E9] font-semibold text-[#725B35] shadow-[0_0_0_1px_rgba(148,122,74,0.12)]'
                                : 'border-[var(--surface-border)] bg-white text-[var(--text)] hover:border-[#947A4A]'
                          }`}
                        >
                          <input
                            id={roomId}
                            type="checkbox"
                            checked={isRoomSelected}
                            aria-invalid={Boolean(error?.type === 'room' && error.finishId === finish.serviceId)}
                            data-focus-invalid={error?.type === 'room' && error.finishId === finish.serviceId && index === 0 ? 'true' : undefined}
                            onChange={() => {
                              const nextRoomIds = isRoomSelected
                                ? selectedRoomIds.filter((id) => id !== room.id)
                                : [...selectedRoomIds, room.id]
                              onUpdateArea(category.id, {
                                finishRoomIds: {
                                  ...(area.finishRoomIds || {}),
                                  [finish.serviceId]: nextRoomIds,
                                },
                              })
                            }}
                            className="size-5 shrink-0 accent-[#947A4A]"
                          />
                          <span className="min-w-0 flex-1">{roomName}</span>
                          <span className="shrink-0 text-xs text-[var(--muted-text)]">
                            {hasSurface ? `${room.surfaceSqm} m²` : text.project.surfaceToConfirm}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  {error?.type === 'room' && error.finishId === finish.serviceId && (
                    <p id={`${category.id}-${finish.serviceId}-room-error`} role="alert" className="mt-3 text-sm font-medium text-red-700">
                      {errorMessage}
                    </p>
                  )}
                </fieldset>
              )}
            </article>
          )
        })}
      </div>
      {errorMessage && error?.type !== 'room' && (
        <p id={finishErrorId} role="alert" className="mt-3 text-sm font-medium text-red-700">
          {errorMessage}
        </p>
      )}
    </fieldset>
  )
}

export default FinishPicker
