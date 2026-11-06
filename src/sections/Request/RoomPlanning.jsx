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

const roomLabel = (room) => roomTypes.find((type) => type.value === room.type)?.label || 'Autre pièce'

const RoomPlanning = ({
  measurementMode, onMeasurementModeChange, rooms, onRoomsChange, roomCounts, onRoomCountsChange,
  preferredAvailability, onAvailabilityChange,
  values, onChange, projectDetails, onProjectDetailsChange, showErrors,
}) => {
  const updateRoom = (roomId, changes) =>
    onRoomsChange(rooms.map((room) => (room.id === roomId ? { ...room, ...changes } : room)))

  const otherType = roomCounts.otherType || ''
  const hasAnyRoomCount = Object.entries(roomCounts).some(
    ([key, count]) => key !== 'otherType' && Number(count) > 0,
  )

  return (
    <div className="space-y-8">
      {/* Connaissance des surfaces */}
      <fieldset className={cardClass}>
        <legend className="px-2 text-xl font-bold text-[var(--primary)]">
          Connaissez-vous la surface de vos pièces ?
        </legend>
        <div className="mt-3 grid gap-3">
          {[
            ['known', 'Oui, je connais les surfaces'],
            ['unknown', 'Non, je ne connais pas les surfaces'],
            ['visit', 'Je préfère une visite sur place'],
          ].map(([value, label]) => {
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
                  className="size-5 accent-[var(--primary)]"
                />
                {label}
              </label>
            )
          })}
        </div>
        {showErrors && !measurementMode && (
          <p role="alert" className={errorClass}>Choisissez une option pour continuer.</p>
        )}
      </fieldset>

      <label className={labelClass}>
        Type de bien
        <select name="propertyType" value={values.propertyType} onChange={onChange} className={fieldClass}>
          <option value="">Choisir…</option>
          {propertyTypes.map((type) => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
        {showErrors && !values.propertyType && (
          <span role="alert" className={errorClass}>Choisissez le type de bien.</span>
        )}
      </label>

      {/* Surfaces connues : une fiche par pièce */}
      {measurementMode === 'known' && (
        <section className="space-y-5" aria-label="Surfaces des pièces">
          <div>
            <h3 className="text-xl font-bold text-[var(--primary)]">Vos pièces</h3>
            <p className="mt-1 text-base text-[var(--muted-text)]">
              Remplissez une fiche par pièce. Si vous ne connaissez pas la surface, laissez le champ vide.
            </p>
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
                      Pièce {index + 1} <span className="font-medium text-[var(--muted-text)]">— {roomLabel(room)}</span>
                    </h4>
                  </div>
                  {rooms.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Supprimer la pièce ${index + 1}`}
                      onClick={() => onRoomsChange(rooms.filter((item) => item.id !== room.id))}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 size={18} aria-hidden="true" />
                      Supprimer
                    </button>
                  )}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={labelClass}>
                    Type de pièce
                    <select
                      className={fieldClass}
                      value={room.type}
                      onChange={(event) => updateRoom(room.id, { type: event.target.value })}
                    >
                      {roomTypes.map((type) => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    Surface (m²)
                    <input
                      className={fieldClass}
                      type="number"
                      min="0.01"
                      max={estimateLimits.surfaceSqmMax}
                      step="0.01"
                      inputMode="decimal"
                      value={room.surfaceSqm}
                      onChange={(event) => updateRoom(room.id, { surfaceSqm: event.target.value })}
                      placeholder="Ex. 15"
                      aria-invalid={showErrors && hasInvalidSurface}
                    />
                    <span className={hintClass}>Facultatif — à confirmer si vous laissez vide.</span>
                    {showErrors && hasInvalidSurface && (
                      <span role="alert" className={errorClass}>
                        Saisissez une surface supérieure à 0 et inférieure ou égale à {estimateLimits.surfaceSqmMax} m², ou laissez le champ vide.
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
            Ajouter une pièce
          </button>
        </section>
      )}

      {/* Surfaces inconnues : nombre de pièces par type */}
      {measurementMode === 'unknown' && (
        <section className={cardClass}>
          <h3 className="text-xl font-bold text-[var(--primary)]">Vos pièces</h3>
          <p className="mt-1 text-base text-[var(--muted-text)]">
            Indiquez combien de pièces de chaque type. Aucune surface ne sera estimée.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {roomTypes.map((type) => (
              <label key={type.value} className={labelClass}>
                {type.value === 'autre' ? 'Autres pièces' : `${type.label}s`}
                <input
                  className={fieldClass}
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  inputMode="numeric"
                  value={roomCounts[type.value] || ''}
                  onChange={(event) => onRoomCountsChange({ ...roomCounts, [type.value]: event.target.value })}
                  placeholder="Ex. 2"
                />
              </label>
            ))}
          </div>

          {Number(roomCounts.autre) > 0 && (
            <label className={`${labelClass} mt-5`}>
              Précisez les autres pièces
              <input
                className={fieldClass}
                value={otherType}
                onChange={(event) => onRoomCountsChange({ ...roomCounts, otherType: event.target.value })}
                maxLength={60}
                placeholder="Ex. buanderie"
              />
            </label>
          )}

          {showErrors && (!hasAnyRoomCount || (Number(roomCounts.autre) > 0 && !otherType.trim())) && (
            <p role="alert" className={`${errorClass} mt-4`}>
              Indiquez au moins une pièce, et précisez les autres pièces si nécessaire.
            </p>
          )}
        </section>
      )}

      {/* Visite sur place */}
      {measurementMode === 'visit' && (
        <section className={`${cardClass} space-y-6`}>
          <h3 className="text-xl font-bold text-[var(--primary)]">Visite sur place</h3>

          <label className={labelClass}>
            Vos disponibilités
            <input
              className={fieldClass}
              value={preferredAvailability}
              onChange={(event) => onAvailabilityChange(event.target.value)}
              maxLength={250}
              placeholder="Ex. en semaine après 16 h"
            />
            <span className={hintClass}>La demande ne confirme pas un rendez-vous.</span>
            {showErrors && !preferredAvailability.trim() && (
              <span role="alert" className={errorClass}>Indiquez vos disponibilités.</span>
            )}
          </label>

          <label className={labelClass}>
            Adresse ou quartier
            <input
              className={fieldClass}
              name="address"
              value={values.address}
              onChange={onChange}
              maxLength={250}
              placeholder="Ex. Hydra, Alger"
            />
            {showErrors && !values.address.trim() && (
              <span role="alert" className={errorClass}>Indiquez votre adresse ou votre quartier.</span>
            )}
          </label>
        </section>
      )}

      {/* Description du projet */}
      {measurementMode && (
        <label className={labelClass}>
          Décrivez votre projet <span className="font-normal text-[var(--muted-text)]">(facultatif)</span>
          <textarea
            className="mt-2 w-full rounded-xl border-2 border-[var(--surface-border)] px-4 py-3 text-base outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20"
            rows={4}
            maxLength={5000}
            value={projectDetails}
            onChange={(event) => onProjectDetailsChange(event.target.value)}
            placeholder="Précisions utiles pour votre demande…"
          />
        </label>
      )}
    </div>
  )
}

export default RoomPlanning