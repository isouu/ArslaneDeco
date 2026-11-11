import { Plus, Trash2 } from 'lucide-react'
import { estimateLimits, isValidEstimateMeasurement, propertyTypes } from '@/lib/estimatorCatalog'
import { roomTypes } from './roomPlanningUtils'

const fieldClass =
  'mt-2 h-12 w-full rounded-xl border-2 border-[var(--surface-border)] bg-white px-4 text-base text-[var(--text)] outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20'
const labelClass = 'block text-base font-semibold text-[var(--text)]'
const hintClass = 'mt-1.5 block text-sm font-normal text-[var(--muted-text)]'
const errorClass = 'mt-1.5 block text-sm font-medium text-red-700'
const cardClass = 'rounded-2xl border-2 border-[var(--surface-border)] bg-white p-5 sm:p-6'

const newRoom = () => ({
  id: `${Date.now()}-${Math.random()}`,
  type: 'chambre',
  name: '', // rempli automatiquement par updateRooms (ex. "Chambre 2")
  surfaceSqm: '',
})

const roomLabel = (room, locale = 'fr') => {
  const roomType = roomTypes.find((type) => type.value === room.type)
  if (locale === 'AR') {
    const localized = {
      chambre: 'غرفة',
      salon: 'صالة',
      cuisine: 'مطبخ',
      'salle-de-bain': 'حمام',
      autre: 'أخرى',
    }
    return localized[room.type] || 'أخرى'
  }
  return roomType?.label || 'Autre pièce'
}

const RoomPlanning = ({
  measurementMode, onMeasurementModeChange, rooms, onRoomsChange, roomCounts, onRoomCountsChange,
  preferredAvailability, onAvailabilityChange,
  values, onChange, projectDetails, onProjectDetailsChange, showErrors, t = { project: {} },
}) => {
  const updateRoom = (roomId, changes) =>
    onRoomsChange(rooms.map((room) => (room.id === roomId ? { ...room, ...changes } : room)))

  const otherType = roomCounts.otherType || ''
  const hasAnyRoomCount = Object.entries(roomCounts).some(
    ([key, count]) => key !== 'otherType' && Number(count) > 0,
  )
  const localizedRoomTypes = t.language === 'AR'
    ? [
        { value: 'chambre', label: 'غرفة' },
        { value: 'salon', label: 'صالة' },
        { value: 'cuisine', label: 'مطبخ' },
        { value: 'salle-de-bain', label: 'حمام' },
        { value: 'autre', label: 'أخرى' },
      ]
    : roomTypes
  const invalidRoomCountTypes = localizedRoomTypes
    .filter(({ value }) => {
      const count = roomCounts[value]
      if (count === '' || count == null) return false
      const parsed = Number(count)
      return !Number.isInteger(parsed) || parsed < 0 || parsed > 100
    })
    .map(({ value }) => value)
  const firstRoomCountError = invalidRoomCountTypes[0] || (!hasAnyRoomCount ? localizedRoomTypes[0]?.value : '')
  const otherRoomTypeMissing = Number(roomCounts.autre) > 0 && !otherType.trim()

  return (
    <div className="space-y-8">
      {/* Connaissance des surfaces */}
      <fieldset className={cardClass} aria-invalid={showErrors && !measurementMode}>
        <legend className="px-2 text-xl font-bold text-[var(--primary)]">
          {t.project.measurementPrompt || 'Connaissez-vous la surface de vos pièces ?'}
        </legend>
        <div className="mt-3 grid gap-3">
          {[
            ['known', t.project.measurementOptions?.known || 'Oui, je connais les surfaces'],
            ['unknown', t.project.measurementOptions?.unknown || 'Non, je ne connais pas les surfaces'],
            ['visit', t.project.measurementOptions?.visit || 'Je préfère une visite sur place'],
          ].map(([value, label], index) => {
            const active = measurementMode === value
            return (
              <label
                key={value}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-base font-semibold transition ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--bg)] text-[var(--primary)]'
                    : 'border-[var(--surface-border)] hover:border-[var(--moss)]'
                }`}
              >
                <input
                  type="radio"
                  name="measurementMode"
                  value={value}
                  checked={active}
                  onChange={() => onMeasurementModeChange(value)}
                  aria-invalid={showErrors && !measurementMode}
                  data-focus-invalid={showErrors && !measurementMode && index === 0 ? 'true' : undefined}
                  className="size-5 accent-[var(--primary)]"
                />
                {label}
              </label>
            )
          })}
        </div>
        {showErrors && !measurementMode && (
          <p role="alert" className={errorClass}>{t.validation?.measurement || 'Choisissez une option pour continuer.'}</p>
        )}
      </fieldset>

      <div className={cardClass} aria-invalid={showErrors && !values.propertyType}>
        <div className="mb-4">
          <h3 className="text-xl font-bold text-[var(--primary)]">{t.project.propertyTypeTitle || 'Quel est votre type de bien ?'}</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {propertyTypes.map((type, index) => {
            const active = values.propertyType === type.value
            const localizedLabel = t.language === 'AR'
              ? {
                  villa: 'فيلا',
                  appartement: 'شقة',
                  'local-commercial': 'محل تجاري',
                  bureau: 'مكتب',
                }[type.value] || type.label
              : type.label
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => onChange({ target: { name: 'propertyType', value: type.value } })}
                aria-pressed={active}
                aria-invalid={showErrors && !values.propertyType}
                data-focus-invalid={showErrors && !values.propertyType && index === 0 ? 'true' : undefined}
                className={`flex min-h-14 cursor-pointer items-center rounded-xl border-2 px-4 py-3 text-left transition ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--bg)] shadow-[0_0_0_2px_rgba(24,51,43,0.12)]'
                    : 'border-[var(--surface-border)] bg-white hover:border-[var(--moss)]'
                }`}
              >
                <span className="text-base font-bold text-[var(--primary)]">{localizedLabel}</span>
              </button>
            )
          })}
        </div>
        {showErrors && !values.propertyType && (
          <span role="alert" className={`${errorClass} mt-3 block`}>{t.project.propertyTypeError || 'Choisissez le type de bien.'}</span>
        )}
      </div>

      {/* Surfaces connues : une fiche par pièce */}
      {measurementMode === 'known' && (
        <section className="space-y-5" aria-label={t.project.roomsTitle}>
          <div>
            <h3 className="text-xl font-bold text-[var(--primary)]">{t.project.roomsTitle}</h3>
            <p className="mt-1 text-base text-[var(--muted-text)]">{t.project.knownRoomsHint}</p>
          </div>

          {rooms.map((room, index) => {
            const hasInvalidSurface = room.surfaceSqm !== '' && !isValidEstimateMeasurement('sqm', room.surfaceSqm)
            return (
              <article key={room.id} className={`${cardClass} space-y-5 bg-[var(--bg)]/40`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 items-center justify-center rounded-full bg-[var(--primary)] text-base font-bold text-white"
                    >
                      {index + 1}
                    </span>
                    <h4 className="text-lg font-bold text-[var(--text)]">
                      {t.language === 'AR' ? 'غرفة' : 'Pièce'} {index + 1} <span className="font-medium text-[var(--muted-text)]">— {roomLabel(room, t.language)}</span>
                    </h4>
                  </div>
                  {rooms.length > 1 && (
                    <button
                      type="button"
                      aria-label={t.language === 'AR' ? `حذف الغرفة ${index + 1}` : `Supprimer la pièce ${index + 1}`}
                      onClick={() => onRoomsChange(rooms.filter((item) => item.id !== room.id))}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 size={18} aria-hidden="true" />
                      {t.buttons.removeRoom || 'Supprimer'}
                    </button>
                  )}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={labelClass}>
                    {t.project.roomType || 'Type de pièce'}
                    <select
                      className={fieldClass}
                      value={room.type}
                      onChange={(event) => updateRoom(room.id, { type: event.target.value })}
                    >
                      {localizedRoomTypes.map((type) => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    {t.project.roomSurface || 'Surface (m²)'}
                    <input
                      className={fieldClass}
                      type="number"
                      min="0.01"
                      max={estimateLimits.surfaceSqmMax}
                      step="0.01"
                      inputMode="decimal"
                      value={room.surfaceSqm}
                      onChange={(event) => updateRoom(room.id, { surfaceSqm: event.target.value })}
                      placeholder={t.language === 'AR' ? 'مثال: 15' : 'Ex. 15'}
                      aria-invalid={showErrors && hasInvalidSurface}
                      data-focus-invalid={showErrors && hasInvalidSurface ? 'true' : undefined}
                    />
                    <span className={hintClass}>{t.project.roomOptional || 'Facultatif — à confirmer si vous laissez vide.'}</span>
                    {showErrors && hasInvalidSurface && (
                      <span role="alert" className={errorClass}>
                        {t.validation?.roomSurface || `Saisissez une surface supérieure à 0 et inférieure ou égale à ${estimateLimits.surfaceSqmMax} m², ou laissez le champ vide.`}
                      </span>
                    )}
                  </label>
                </div>
              </article>
            )
          })}

          <button
            type="button"
            onClick={() => onRoomsChange([...rooms, newRoom()])}
            className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-6 text-base font-bold text-white shadow-md transition hover:opacity-90 focus:outline-none focus:ring-4 focus:ring-[var(--moss)]/30"
          >
            <Plus size={20} aria-hidden="true" />
            {t.buttons.addRoom || 'Ajouter une pièce'}
          </button>
        </section>
      )}

      {/* Surfaces inconnues : nombre de pièces par type */}
      {measurementMode === 'unknown' && (
        <section className={cardClass} aria-invalid={showErrors && (!hasAnyRoomCount || invalidRoomCountTypes.length > 0 || otherRoomTypeMissing)}>
          <h3 className="text-xl font-bold text-[var(--primary)]">{t.project.roomsTitle}</h3>
          <p className="mt-1 text-base text-[var(--muted-text)]">{t.project.unknownRoomsHint}</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {localizedRoomTypes.map((type) => (
              <label key={type.value} className={labelClass}>
                {type.value === 'autre' ? (t.project.otherRooms || 'Autres pièces') : (t.language === 'AR' ? `${type.label}` : `${type.label}s`)}
                <input
                  className={fieldClass}
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  inputMode="numeric"
                  aria-invalid={showErrors && (invalidRoomCountTypes.includes(type.value) || firstRoomCountError === type.value)}
                  data-focus-invalid={showErrors && firstRoomCountError === type.value ? 'true' : undefined}
                  value={roomCounts[type.value] || ''}
                  onChange={(event) => onRoomCountsChange({ ...roomCounts, [type.value]: event.target.value })}
                  placeholder={t.language === 'AR' ? 'مثال: 2' : 'Ex. 2'}
                />
                {showErrors && invalidRoomCountTypes.includes(type.value) && (
                  <span role="alert" className={errorClass}>
                    {t.validation?.roomCount || 'Indiquez un nombre entier entre 0 et 100.'}
                  </span>
                )}
                {showErrors && !hasAnyRoomCount && invalidRoomCountTypes.length === 0 && type.value === firstRoomCountError && (
                  <span role="alert" className={errorClass}>{t.project.roomRequired}</span>
                )}
              </label>
            ))}
          </div>

          {Number(roomCounts.autre) > 0 && (
            <label className={`${labelClass} mt-5`}>
              {t.project.otherRoomsHint || 'Précisez les autres pièces'}
              <input
                className={fieldClass}
                value={otherType}
                onChange={(event) => onRoomCountsChange({ ...roomCounts, otherType: event.target.value })}
                maxLength={60}
                placeholder={t.project.otherRoomPlaceholder}
                aria-invalid={showErrors && otherRoomTypeMissing}
                data-focus-invalid={showErrors && otherRoomTypeMissing ? 'true' : undefined}
              />
              {showErrors && otherRoomTypeMissing && (
                <span role="alert" className={errorClass}>
                  {t.validation?.required || 'Ce champ est obligatoire.'}
                </span>
              )}
            </label>
          )}
        </section>
      )}

      {/* Visite sur place */}
      {measurementMode === 'visit' && (
        <section className={`${cardClass} space-y-6`}>
          <h3 className="text-xl font-bold text-[var(--primary)]">{t.project.visitTitle}</h3>

          <label className={labelClass}>
            {t.project.availabilityTitle || 'Vos disponibilités'}
            <input
              className={fieldClass}
              value={preferredAvailability}
              onChange={(event) => onAvailabilityChange(event.target.value)}
              maxLength={250}
              placeholder={t.language === 'AR' ? 'مثال: خلال الأسبوع بعد الساعة 16' : 'Ex. en semaine après 16 h'}
              aria-invalid={showErrors && !preferredAvailability.trim()}
              data-focus-invalid={showErrors && !preferredAvailability.trim() ? 'true' : undefined}
            />
            <span className={hintClass}>{t.project.availabilityHint || 'La demande ne confirme pas un rendez-vous.'}</span>
            {showErrors && !preferredAvailability.trim() && (
              <span role="alert" className={errorClass}>{t.validation?.availability || 'Indiquez vos disponibilités.'}</span>
            )}
          </label>

          <label className={labelClass}>
            {t.contact.address || 'Adresse'}
            <input
              className={fieldClass}
              name="address"
              value={values.address}
              onChange={onChange}
              maxLength={250}
              placeholder={t.project.visitAddressPlaceholder}
              aria-invalid={showErrors && !values.address.trim()}
              data-focus-invalid={showErrors && !values.address.trim() ? 'true' : undefined}
            />
            {showErrors && !values.address.trim() && (
              <span role="alert" className={errorClass}>{t.validation?.address || 'Indiquez votre adresse ou votre quartier.'}</span>
            )}
          </label>
        </section>
      )}

      {/* Description du projet */}
      {measurementMode && (
        <label className={labelClass}>
          {t.project.projectDescription || 'Décrivez votre projet'}
          <textarea
            className="mt-2 w-full rounded-xl border-2 border-[var(--surface-border)] px-4 py-3 text-base outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20"
            rows={4}
            maxLength={5000}
            value={projectDetails}
            onChange={(event) => onProjectDetailsChange(event.target.value)}
            placeholder={t.project.projectDescriptionHint || 'Précisions utiles pour votre demande…'}
          />
        </label>
      )}
    </div>
  )
}

export default RoomPlanning