import { Pencil } from 'lucide-react'
import { propertyTypes } from '@/lib/estimatorCatalog'
import { roomTypes, serviceTypes } from './roomPlanningUtils'

const currency = new Intl.NumberFormat('fr-DZ')

const RequestSummary = ({
  values,
  estimateLines,
  estimatedTotalDA,
  estimateNeedsQuote,
  measurementMode = 'known',
  rooms = [],
  roomCounts = {},
  requestedServices = [],
  preferredAvailability = '',
  photos = [],
  onEdit,
}) => {
  const propertyLabel = propertyTypes.find((item) => item.value === values.propertyType)?.label

  return (
    <section aria-live="polite" className="space-y-5">
      <h2 className="text-xl font-bold text-[var(--primary)]">Récapitulatif de votre demande</h2>

      <SummaryGroup title="Vos coordonnées" onEdit={() => onEdit(1)}>
        <SummaryLine label="Nom" value={`${values.firstName} ${values.lastName}`} />
        <SummaryLine label="Téléphone" value={values.phone} />
        <SummaryLine label="Ville / Wilaya" value={values.wilaya} />
        <SummaryLine label="Adresse" value={values.address} />
      </SummaryGroup>

      <SummaryGroup title="Votre projet" onEdit={() => onEdit(2)}>
        <SummaryLine label="Type de bien" value={propertyLabel} />
        <SummaryLine label="Méthode de mesure" value={{ known: 'Dimensions connues', unknown: 'Dimensions à confirmer', visit: 'Visite sur place demandée' }[measurementMode]} />
        {measurementMode === 'known' ? <ul className="space-y-3 pt-2">
          {rooms.map((room, index) => {
            return <li key={room.id || index} className="rounded-xl bg-[var(--bg)] p-3">
              <p className="font-semibold text-[var(--text)]">{room.name || roomTypes.find((type) => type.value === room.type)?.label || `Pièce ${index + 1}`}</p>
              <p className="mt-1 text-xs text-[var(--muted-text)]">Type : {roomTypes.find((type) => type.value === room.type)?.label || room.type}</p>
              <p className="mt-1 text-xs text-[var(--muted-text)]">Surface : {room.surfaceSqm !== '' && room.surfaceSqm != null ? `${room.surfaceSqm} m²` : 'Surface à confirmer'}</p>
              {room.services.length > 0 && <p className="mt-1 text-xs text-[var(--muted-text)]">Prestations : {serviceTypes.filter(({ value }) => room.services.includes(value)).map(({ label }) => label).join(' · ')}</p>}
            </li>
          })}
        </ul> : <>
          {measurementMode === 'unknown' && <ul className="mt-2 grid gap-2 sm:grid-cols-2">{roomTypes.filter(({ value }) => Number(roomCounts[value]) > 0).map((type) => <li key={type.value} className="rounded-lg bg-[var(--bg)] px-3 py-2 text-sm">{roomCounts[type.value]} × {type.value === 'autre' ? (roomCounts.otherType || 'Autres pièces') : type.label}</li>)}</ul>}
          <SummaryLine label="Services" value={serviceTypes.filter(({ value }) => requestedServices.includes(value)).map(({ label }) => label).join(', ')} />
          <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">Surface à confirmer · Devis à confirmer</p>
          {measurementMode === 'visit' && <SummaryLine label="Disponibilités souhaitées" value={preferredAvailability} />}
        </>}
        {values.projectDetails && <SummaryLine label="Précisions" value={values.projectDetails} />}
        {photos.length > 0 && <SummaryLine label="Photos jointes" value={`${photos.length} photo${photos.length > 1 ? 's' : ''}`} />}
        {measurementMode === 'known' && <ul className="space-y-3 pt-2">
          {[...new Map(estimateLines.map((line) => [line.categoryId, line])).values()].map((line) => (
            <li key={line.categoryId} className="rounded-xl bg-[var(--bg)] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--text)]">{line.categoryLabel}</p>
                  <p className="mt-1 text-xs text-[var(--muted-text)]">
                    {line.surfaceSqm != null ? `${line.surfaceSqm} m²` : '— m²'}
                    {' · '}
                    {line.roomCount != null ? `${line.roomCount} pièce${line.roomCount > 1 ? 's' : ''}` : '— pièce'}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>}
      </SummaryGroup>

      <SummaryGroup title="Finitions" onEdit={() => onEdit(3)}>
        <ul className="space-y-3">
          {estimateLines.map((line) => (
            <li key={`${line.categoryId}-${line.serviceId}`} className="rounded-xl bg-[var(--bg)] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--text)]">{line.categoryLabel}</p>
                  <p className="text-sm text-[var(--muted-text)]">
                    {line.serviceName}
                    {line.technicalName && <span className="text-xs"> ({line.technicalName})</span>}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-text)]">
                    {line.surfaceSqm != null
                      ? `${line.surfaceSqm} m²${line.rateDAperSqm ? ` · ${currency.format(line.rateDAperSqm)} DA/m²` : ''}`
                      : '— m²'}
                    {' · '}
                    {line.roomCount != null ? `${line.roomCount} pièce${line.roomCount > 1 ? 's' : ''}` : '— pièce'}
                  </p>
                </div>
                <p className="shrink-0 text-right text-sm font-semibold text-[var(--primary)]">
                  {line.subtotalDA !== null ? `${currency.format(line.subtotalDA)} DA` : 'Sur devis'}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-start justify-between gap-3 border-t border-[var(--surface-border)] pt-3">
          <span className="font-semibold text-[var(--text)]">
            {estimateNeedsQuote ? 'Sous-total estimatif' : 'Total estimatif'}
          </span>
          <span className="text-right font-bold text-[var(--primary)]">
            {estimatedTotalDA > 0 ? `${currency.format(estimatedTotalDA)} DA` : 'À confirmer'}
          </span>
        </div>
        {estimateNeedsQuote && (
          <p className="mt-2 text-xs leading-5 text-[var(--muted-text)]">
            Certaines finitions nécessitent un devis. Ce montant n’est pas le prix final.
          </p>
        )}
        {values.projectDetails && (
          <SummaryLine label="Précisions" value={values.projectDetails} />
        )}
      </SummaryGroup>
    </section>
  )
}

const SummaryGroup = ({ title, onEdit, children }) => (
  <section className="border-t border-[var(--surface-border)] pt-4 first:border-0 first:pt-0">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="font-semibold text-[var(--text)]">{title}</h3>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex min-h-12 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--primary)] transition hover:bg-[var(--bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] motion-reduce:transition-none"
      >
        <Pencil size={14} aria-hidden="true" />
        Modifier
      </button>
    </div>
    <div className="space-y-1">{children}</div>
  </section>
)

const SummaryLine = ({ label, value }) => (
  <p className="break-words text-sm text-[var(--muted-text)]">
    <span className="font-medium text-[var(--text)]">{label} :</span> {value || 'Non renseigné'}
  </p>
)

export default RequestSummary
