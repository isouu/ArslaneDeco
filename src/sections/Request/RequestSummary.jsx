import { Pencil } from 'lucide-react'
import { propertyTypes } from '@/lib/estimatorCatalog'
import { getLocalizedFinishName } from '@/lib/translations'
import { roomTypes } from './roomPlanningUtils'

const currency = new Intl.NumberFormat('fr-DZ')
const arabicCurrency = new Intl.NumberFormat('ar-DZ')
const arabicRoomTypes = {
  chambre: 'غرفة',
  salon: 'صالة',
  cuisine: 'مطبخ',
  'salle-de-bain': 'حمام',
  autre: 'أخرى',
}

const RequestSummary = ({
  values,
  estimateLines,
  estimatedTotalDA,
  estimateNeedsQuote,
  measurementMode = 'known',
  serviceType = 'supply-and-installation',
  rooms = [],
  roomCounts = {},
  preferredAvailability = '',
  photos = [],
  onEdit,
  t = { summary: {} },
}) => {
  const isArabic = t.language === 'AR'
  const fmt = isArabic ? arabicCurrency : currency
  const unit = t.ui?.currency || 'DA'

  const propertyLabel = isArabic
    ? t.project?.propertyType?.[values.propertyType] || propertyTypes.find((item) => item.value === values.propertyType)?.label
    : propertyTypes.find((item) => item.value === values.propertyType)?.label

  const methodLabel = {
    known: isArabic ? 'أبعاد معروفة' : 'Dimensions connues',
    unknown: isArabic ? 'الأبعاد ستُحدّد لاحقًا' : 'Dimensions à confirmer',
    visit: isArabic ? 'زيارة ميدانية مطلوبة' : 'Visite sur place demandée',
  }[measurementMode]

  const serviceTypeLabel = t.project?.serviceTypeOptions?.[
    serviceType === 'installation-only' ? 'installationOnly' : 'supplyAndInstallation'
  ]

  const lines = estimateLines.filter((line) => line.serviceId !== 'fourniture')
  const categories = [...lines.reduce((map, line) => {
    const group = map.get(line.categoryId)
    if (group) group.lines.push(line)
    else map.set(line.categoryId, {
      id: line.categoryId,
      label: t.catalog?.[line.categoryId]?.label || line.categoryLabel,
      lines: [line],
    })
    return map
  }, new Map()).values()]

  const priceText = (line) => {
    if (line.included) return isArabic ? 'مضمن' : 'Inclus'
    if (line.subtotalDA === null) return isArabic ? 'عند الطلب' : 'Sur devis'
    return `${fmt.format(line.subtotalDA)} ${unit}`
  }

  return (
    <section aria-live="polite" dir={isArabic ? 'rtl' : 'ltr'} className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">{t.summary.title || 'Récapitulatif de votre demande'}</h2>

      <Card title={t.summary.contact || 'Vos coordonnées'} onEdit={() => onEdit(1)} t={t}>
        <Row label={t.contact?.lastName || 'Nom'} value={`${values.firstName} ${values.lastName}`.trim()} />
        <Row label={t.contact?.phone || 'Téléphone'} value={values.phone} />
        <Row label={t.contact?.wilaya || 'Ville / Wilaya'} value={values.wilaya} />
        <Row label={t.contact?.address || 'Adresse'} value={values.address} />
      </Card>

      <Card title={t.summary.project || 'Votre projet'} onEdit={() => onEdit(2)} t={t}>
        <Row label={t.summary.type || 'Type de bien'} value={propertyLabel} />
        {serviceTypeLabel && <Row label={t.project?.serviceTypeTitle || 'Service'} value={serviceTypeLabel} />}
        <Row label={t.summary.method || 'Mesures'} value={methodLabel} />

        {measurementMode === 'known' && rooms.map((room, index) => {
          const typeLabel = isArabic
            ? arabicRoomTypes[room.type] || 'أخرى'
            : roomTypes.find((type) => type.value === room.type)?.label || room.type
          const typeIndex = rooms.slice(0, index + 1).filter((entry) => entry.type === room.type).length
          const name = isArabic ? `${typeLabel} ${typeIndex}` : room.name || typeLabel || `Pièce ${index + 1}`
          const hasSurface = room.surfaceSqm !== '' && room.surfaceSqm != null
          return <Row key={room.id || index} label={name} value={hasSurface ? `${room.surfaceSqm} m²` : (isArabic ? 'المساحة لاحقًا' : 'Surface à confirmer')} />
        })}

        {measurementMode === 'unknown' && roomTypes.filter(({ value }) => Number(roomCounts[value]) > 0).map((type) => (
          <Row
            key={type.value}
            label={type.value === 'autre' ? (roomCounts.otherType || (isArabic ? 'غرف أخرى' : 'Autres pièces')) : isArabic ? arabicRoomTypes[type.value] : type.label}
            value={`× ${roomCounts[type.value]}`}
          />
        ))}

        {measurementMode === 'visit' && preferredAvailability && (
          <Row label={t.summary.availability || 'Disponibilités'} value={preferredAvailability} />
        )}
        {photos.length > 0 && <Row label={isArabic ? 'صور' : 'Photos'} value={String(photos.length)} />}
        {values.projectDetails && <Row label={t.summary.details || 'Précisions'} value={values.projectDetails} />}
      </Card>

      <Card title={t.summary.areas || 'Zones et finitions'} onEdit={() => onEdit(3)} t={t}>
        {categories.map((category) => (
          <div key={category.id} className="pt-3 first:pt-0">
            <h4 className="text-sm font-bold text-slate-900">{category.label}</h4>
            {category.lines.map((line) => {
              const name = isArabic
                ? getLocalizedFinishName('ar', line.serviceId, line.technicalName || line.serviceName)
                : t.catalog?.finishes?.[line.serviceId]?.name || line.technicalName || line.serviceName
              const roomDetails = (line.assignedRooms || []).map((room) => {
                const roomTypeLabel = isArabic
                  ? arabicRoomTypes[room.type] || 'أخرى'
                  : roomTypes.find((type) => type.value === room.type)?.label || room.type
                const roomIndex = rooms.filter((entry) => entry.type === room.type).findIndex((entry) => entry.id === room.roomId) + 1
                const roomName = isArabic
                  ? `${roomTypeLabel} ${roomIndex}`
                  : room.name || roomTypeLabel
                const surface = room.surfaceSqm == null
                  ? t.project?.surfaceToConfirm || (isArabic ? 'تُحدد لاحقًا' : 'À confirmer')
                  : `${room.surfaceSqm} m²`
                return `${roomName} (${surface})`
              })
              const detail = [
                line.surfaceSqm != null && `${line.surfaceSqm} m²`,
                line.roomCount != null && `${line.roomCount} ${isArabic ? 'غرفة' : 'pièce(s)'}`,
                roomDetails.length > 0 && `${t.summary?.roomsLabel || (isArabic ? 'الغرف' : 'Pièces')} : ${roomDetails.join(isArabic ? '، ' : ', ')}`,
              ].filter(Boolean).join(' · ')
              return (
                <div key={`${line.categoryId}-${line.serviceId}`} className="flex items-start justify-between gap-3 py-1.5 text-sm">
                  <span className="text-slate-600">{name}{detail && <span className="text-slate-400"> · {detail}</span>}</span>
                  <span className="shrink-0 font-medium text-slate-900">{priceText(line)}</span>
                </div>
              )
            })}
          </div>
        ))}

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <span className="font-semibold text-slate-900">
            {estimateNeedsQuote ? (t.summary.subtotal || 'Sous-total estimatif') : (t.summary.total || 'Total estimatif')}
          </span>
          <span className="text-lg font-bold text-slate-900">
            {estimatedTotalDA > 0 ? `${fmt.format(estimatedTotalDA)} ${unit}` : (isArabic ? 'قيد التأكيد' : 'À confirmer')}
          </span>
        </div>
        {estimateNeedsQuote && (
          <p className="mt-2 text-xs text-slate-500">
            {t.summary.quoteHint || 'Certaines finitions nécessitent un devis. Ce montant n’est pas le prix final.'}
          </p>
        )}
      </Card>
    </section>
  )
}

const Card = ({ title, onEdit, children, t }) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="font-bold text-slate-900">{title}</h3>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#001B48] px-3 text-sm font-semibold text-white hover:bg-[#07356f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#001B48] focus-visible:ring-offset-2"
      >
        <Pencil size={14} aria-hidden="true" />
        {t.buttons?.edit || 'Modifier'}
      </button>
    </div>
    <div>{children}</div>
  </section>
)

const Row = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
    <span className="text-slate-500">{label}</span>
    <span className="break-words text-right font-medium text-slate-900">{value || 'Non renseigné'}</span>
  </div>
)

export default RequestSummary