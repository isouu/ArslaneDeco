import { Plus, Trash2 } from 'lucide-react'
import { estimateLimits, isValidEstimateMeasurement, propertyTypes } from '@/lib/estimatorCatalog'
import { roomTypes, serviceTypes } from './roomPlanningUtils'

const fieldClass = 'mt-1.5 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20'
const roomName = (room) => room.name || roomTypes.find((type) => type.value === room.type)?.label || 'Autre pièce'

const RoomPlanning = ({
  measurementMode, onMeasurementModeChange, rooms, onRoomsChange, roomCounts, onRoomCountsChange,
  requestedServices, onRequestedServicesChange, preferredAvailability, onAvailabilityChange,
  values, onChange, projectDetails, onProjectDetailsChange, showErrors,
}) => {
  const updateRoom = (roomId, changes) => onRoomsChange(rooms.map((room) => room.id === roomId ? { ...room, ...changes } : room))
  const toggleService = (list, service) => list.includes(service) ? list.filter((item) => item !== service) : [...list, service]

  return (
    <div className="space-y-6">
      <fieldset className="rounded-2xl border border-[var(--surface-border)] p-4 sm:p-5">
        <legend className="px-1 text-lg font-bold text-[var(--primary)]">Connaissez-vous la surface de vos pièces ?</legend>
        <div className="mt-3 grid gap-3">
          {[
            ['known', 'Oui, je connais les surfaces'],
            ['unknown', 'Non, je ne connais pas les surfaces'],
            ['visit', 'Je préfère une visite sur place'],
          ].map(([value, label]) => (
            <label key={value} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition ${measurementMode === value ? 'border-[var(--primary)] bg-[var(--bg)] text-[var(--primary)]' : 'border-[var(--surface-border)] hover:border-[var(--moss)]'}`}>
              <input type="radio" name="measurementMode" value={value} checked={measurementMode === value} onChange={() => onMeasurementModeChange(value)} className="size-4 accent-[var(--primary)]" />
              {label}
            </label>
          ))}
        </div>
        {showErrors && !measurementMode && <p role="alert" className="mt-3 text-sm text-red-700">Choisissez une option pour continuer.</p>}
      </fieldset>

      <label className="block text-sm font-semibold text-[var(--text)]">Type de bien<select name="propertyType" value={values.propertyType} onChange={onChange} className={fieldClass}><option value="">Choisir…</option>{propertyTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select>{showErrors && !values.propertyType && <span role="alert" className="mt-1 block text-xs text-red-700">Choisissez le type de bien.</span>}</label>

      {measurementMode === 'known' && (
        <section className="space-y-4" aria-label="Surfaces des pièces">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h3 className="font-bold text-[var(--primary)]">Vos pièces</h3><p className="mt-1 text-sm text-[var(--muted-text)]">Indiquez la surface connue de chaque pièce. Si vous ne la connaissez pas, laissez le champ vide.</p></div>
            <button type="button" onClick={() => onRoomsChange([...rooms, { id: `${Date.now()}-${Math.random()}`, type: 'chambre', name: '', surfaceSqm: '', services: [] }])} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--surface-border)] px-4 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--bg)]"><Plus size={17} aria-hidden="true" />Ajouter une pièce</button>
          </div>
          {rooms.map((room, index) => {
            const hasInvalidSurface = room.surfaceSqm !== '' && !isValidEstimateMeasurement('sqm', room.surfaceSqm)
            return (
              <article key={room.id} className="space-y-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--bg)]/50 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3"><h4 className="font-semibold text-[var(--text)]">Pièce {index + 1}</h4>{rooms.length > 1 && <button type="button" aria-label={`Supprimer ${roomName(room)}`} onClick={() => onRoomsChange(rooms.filter((item) => item.id !== room.id))} className="inline-flex size-10 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"><Trash2 size={17} aria-hidden="true" /></button>}</div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Type<select className={fieldClass} value={room.type} onChange={(event) => updateRoom(room.id, { type: event.target.value })}>{roomTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
                  <label className="text-sm font-semibold">Nom de la pièce<input className={fieldClass} required maxLength={60} value={room.name} onChange={(event) => updateRoom(room.id, { name: event.target.value })} placeholder={`Ex. ${roomName(room)} ${index + 1}`} /></label>
                  <label className="text-sm font-semibold sm:col-span-2">Surface (m²)<input className={fieldClass} type="number" min="0.01" max={estimateLimits.surfaceSqmMax} step="0.01" inputMode="decimal" value={room.surfaceSqm} onChange={(event) => updateRoom(room.id, { surfaceSqm: event.target.value })} placeholder="Ex. 15" aria-invalid={showErrors && hasInvalidSurface} />
                    <span className="mt-1 block text-xs font-normal text-[var(--muted-text)]">Facultatif — Surface à confirmer si vous laissez ce champ vide.</span>
                    {showErrors && hasInvalidSurface && <span role="alert" className="mt-1 block text-xs font-normal text-red-700">Saisissez une surface supérieure à 0 et inférieure ou égale à {estimateLimits.surfaceSqmMax} m², ou laissez le champ vide.</span>}
                  </label>
                </div>
                <fieldset><legend className="text-sm font-semibold">Service souhaité dans cette pièce</legend><div className="mt-2 flex flex-wrap gap-2">{serviceTypes.map((service) => <label key={service.value} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--surface-border)] bg-white px-3 text-sm"><input type="checkbox" checked={room.services.includes(service.value)} onChange={() => updateRoom(room.id, { services: toggleService(room.services, service.value) })} className="accent-[var(--primary)]" />{service.label}</label>)}</div></fieldset>
                {showErrors && !room.name.trim() && <p role="alert" className="text-xs text-red-700">Indiquez le nom de la pièce.</p>}
                {showErrors && !room.services.length && <p role="alert" className="text-xs text-red-700">Choisissez au moins un service pour cette pièce.</p>}
              </article>
            )
          })}
        </section>
      )}

      {measurementMode === 'unknown' && (
        <section className="rounded-2xl border border-[var(--surface-border)] p-4 sm:p-5">
          <h3 className="font-bold text-[var(--primary)]">Pièces et prestations</h3>
          <p className="mt-1 text-sm text-[var(--muted-text)]">Aucune dimension ni surface ne sera estimée.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {roomTypes.map((type) => <label key={type.value} className="text-sm font-semibold">{type.value === 'autre' ? 'Autres pièces' : `${type.label}s`}<input className={fieldClass} type="number" min="0" max="100" step="1" value={roomCounts[type.value] || ''} onChange={(event) => onRoomCountsChange({ ...roomCounts, [type.value]: event.target.value })} placeholder="Ex. 2" /></label>)}
          </div>
          {roomCounts.autre && Number(roomCounts.autre) > 0 && <label className="mt-4 block text-sm font-semibold">Précisez les autres pièces<input className={fieldClass} value={roomCounts.otherType || ''} onChange={(event) => onRoomCountsChange({ ...roomCounts, otherType: event.target.value })} maxLength={60} placeholder="Ex. buanderie" /></label>}
          <fieldset className="mt-5"><legend className="text-sm font-semibold">Services souhaités</legend><div className="mt-2 flex flex-wrap gap-2">{serviceTypes.map((service) => <label key={service.value} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--surface-border)] px-3 text-sm"><input type="checkbox" checked={requestedServices.includes(service.value)} onChange={() => onRequestedServicesChange(toggleService(requestedServices, service.value))} className="accent-[var(--primary)]" />{service.label}</label>)}</div></fieldset>
          {showErrors && (!Object.entries(roomCounts).some(([key, count]) => key !== 'otherType' && Number(count) > 0) || (Number(roomCounts.autre) > 0 && !roomCounts.otherType.trim()) || !requestedServices.length) && <p role="alert" className="mt-3 text-sm text-red-700">Indiquez au moins une pièce, précisez les autres pièces si nécessaire, et choisissez un service.</p>}
        </section>
      )}

      {measurementMode === 'visit' && <label className="block text-sm font-semibold">Disponibilités préférées<input className={fieldClass} value={preferredAvailability} onChange={(event) => onAvailabilityChange(event.target.value)} maxLength={250} placeholder="Ex. en semaine après 16 h" /><span className="mt-1 block text-xs font-normal text-[var(--muted-text)]">La demande ne confirme pas un rendez-vous.</span>{showErrors && !preferredAvailability.trim() && <span role="alert" className="mt-1 block text-xs text-red-700">Indiquez vos disponibilités.</span>}</label>}

      {measurementMode === 'visit' && <fieldset className="rounded-2xl border border-[var(--surface-border)] p-4 sm:p-5"><legend className="px-1 text-sm font-semibold">Services demandes</legend><div className="flex flex-wrap gap-2">{serviceTypes.map((service) => <label key={service.value} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--surface-border)] px-3 text-sm"><input type="checkbox" checked={requestedServices.includes(service.value)} onChange={() => onRequestedServicesChange(toggleService(requestedServices, service.value))} className="accent-[var(--primary)]" />{service.label}</label>)}</div>{showErrors && !requestedServices.length && <p role="alert" className="mt-2 text-sm text-red-700">Choisissez au moins un service.</p>}</fieldset>}

      {measurementMode === 'visit' && <label className="block text-sm font-semibold">Adresse ou quartier<input className={fieldClass} name="address" value={values.address} onChange={onChange} maxLength={250} placeholder="Ex. Hydra, Alger" />{showErrors && !values.address.trim() && <span role="alert" className="mt-1 block text-xs text-red-700">Indiquez votre adresse ou votre quartier.</span>}</label>}

      {measurementMode && <>
        <label className="block text-sm font-semibold">Décrivez votre projet <span className="font-normal text-[var(--muted-text)]">(facultatif)</span><textarea className="mt-1.5 w-full rounded-xl border border-[var(--surface-border)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20" rows={3} maxLength={5000} value={projectDetails} onChange={(event) => onProjectDetailsChange(event.target.value)} placeholder="Précisions utiles pour votre demande…" /></label>
      </>}
    </div>
  )
}

export default RoomPlanning
