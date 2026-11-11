import catalog from '../../shared/estimator-catalog.json'
import { Building2, Layers3, PanelsTopLeft, PaintRoller } from 'lucide-react'
import { quoteServiceGroups } from './quoteServices'

// Modifier les finitions dans shared/estimator-catalog.json. Pour une image personnelle,
// ajoutez image: "/mon-image.jpg" à la finition et placez le fichier dans public/.
const serviceById = new Map(
  quoteServiceGroups.flatMap((group) => group.services.map((service) => [service.id, service])),
)

const icons = { PaintRoller, Building2, PanelsTopLeft, Layers3 }

export const estimateLimits = catalog.estimateLimits
export const propertyTypes = catalog.propertyTypes

const normalizeFinishId = (serviceId) => serviceId

export const defaultIncludedFinishIds = []

export const getDefaultIncludedFinishIds = () => defaultIncludedFinishIds

export const isIncludedFinish = (serviceId) => defaultIncludedFinishIds.includes(normalizeFinishId(serviceId))

export const normalizeSelectedFinishIds = (finishIds = [], categoryId = '') => {
  const activeIncludedIds = getDefaultIncludedFinishIds(categoryId)
  const selected = [...new Set(finishIds.filter(Boolean))]
  const normalized = selected.filter((id) => !activeIncludedIds.includes(normalizeFinishId(id)))
  const included = selected.filter((id) => activeIncludedIds.includes(normalizeFinishId(id)))

  if (included.length === 0) return normalized

  return [...new Set([...normalized, ...activeIncludedIds.filter((id) => included.includes(id))])]
}

// Modifier les prix ici
export const getEffectiveRate = (serviceId) => {
  const normalizedServiceId = normalizeFinishId(serviceId)
  const rate = catalog.ratesDAperSqm[normalizedServiceId]
  return rate ?? null
}

// Options de fourniture
export const isSupplyFinish = (serviceId) => normalizeFinishId(serviceId) === 'fourniture'

export const isValidEstimateMeasurement = (measurementType, value) => {
  const quantity = Number(value)
  if (!Number.isFinite(quantity)) return false

  return measurementType === 'sqm'
    ? quantity > estimateLimits.surfaceSqmMin && quantity <= estimateLimits.surfaceSqmMax
    : measurementType === 'rooms' &&
      Number.isInteger(quantity) &&
      quantity >= estimateLimits.roomCountMin &&
      quantity <= estimateLimits.roomCountMax
}

export const estimatorCategories = catalog.categories.map((category) => ({
  ...category,
  Icon: icons[category.icon],
  image: serviceById.get(category.imageServiceId)?.image,
  finishes: category.finishes.filter((finish) => finish.serviceId !== 'preparation-murs').map((finish) => {
    const service = serviceById.get(finish.serviceId) || serviceById.get(normalizeFinishId(finish.serviceId))
    if (!service) {
      throw new Error(`Prestation introuvable dans le catalogue : ${finish.serviceId}`)
    }
    return {
      ...finish,
      description: finish.description || service.description,
      price: service.price,
      image: finish.serviceId === 'stico'
        ? '/assets/stu1.jpg'
        : finish.serviceId === 'seta'
          ? '/assets/seta1.jpg'
          : finish.image || service.image,
      examples: finish.serviceId === 'stico'
        ? ['/assets/stu2.jpg']
        : finish.serviceId === 'seta'
          ? ['/assets/stea2.jpg']
            : finish.image
              ? [finish.image]
              : service.examples?.length
                ? service.examples
                : service.image
                  ? [service.image]
                  : [],
      rateDAperSqm: getEffectiveRate(finish.serviceId),
    }
  }),
}))

// Calcul du total
export const getEstimateLines = (areas, rooms = []) =>
  estimatorCategories.flatMap((category) => {
    const area = areas[category.id]
    if (!area) return []

    const surfaceSqm = area.surfaceSqm !== '' && area.surfaceSqm != null ? Number(area.surfaceSqm) : null
    const roomCount = area.roomCount !== '' && area.roomCount != null ? Number(area.roomCount) : null
    const finishIds = [...new Set(area.finishIds || [])]
    const filteredFinishIds = finishIds.filter((finishId) => finishId !== 'preparation-murs' && finishId !== 'fourniture')

    return filteredFinishIds.flatMap((finishId) => {
      const finish = category.finishes.find((option) => option.serviceId === finishId)
      if (!finish) return []

      const assignedRooms = area.measurementType === 'sqm'
        ? rooms
          .filter((room) => (area.finishRoomIds?.[finishId] || []).includes(room.id))
          .map((room) => ({
            roomId: room.id,
            name: room.name,
            type: room.type,
            surfaceSqm: room.surfaceSqm === '' || room.surfaceSqm == null ? null : Number(room.surfaceSqm),
          }))
        : []
      const hasUnspecifiedSurface = assignedRooms.some((room) => room.surfaceSqm === null)
      const lineSurfaceSqm = area.measurementType === 'sqm'
        ? assignedRooms.length && !hasUnspecifiedSurface
          ? Math.round(assignedRooms.reduce((total, room) => total + room.surfaceSqm, 0) * 100) / 100
          : null
        : surfaceSqm
      const lineRoomCount = area.measurementType === 'sqm'
        ? assignedRooms.length || null
        : roomCount
      const effectiveRate = getEffectiveRate(finish.serviceId)
      const subtotalDA = effectiveRate && lineSurfaceSqm ? Math.round(effectiveRate * lineSurfaceSqm) : null

      return [{
        categoryId: category.id,
        categoryLabel: category.label,
        serviceId: finish.serviceId,
        serviceName: finish.displayName || finish.name,
        technicalName: finish.technicalName,
        measurementType: area.measurementType,
        surfaceSqm: lineSurfaceSqm,
        roomCount: lineRoomCount,
        assignedRooms,
        rateDAperSqm: effectiveRate,
        subtotalDA,
        quoteRequired: subtotalDA === null,
        included: false,
      }]
    })
  })
