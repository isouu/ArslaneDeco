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
  finishes: category.finishes.map((finish) => {
    const service = serviceById.get(finish.serviceId)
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
      rateDAperSqm: catalog.ratesDAperSqm[finish.serviceId] ?? null,
    }
  }),
}))

export const getEstimateLines = (areas) =>
  estimatorCategories.flatMap((category) => {
    const area = areas[category.id]
    if (!area) return []

    const surfaceSqm = area.surfaceSqm !== '' && area.surfaceSqm != null ? Number(area.surfaceSqm) : null
    const roomCount = area.roomCount !== '' && area.roomCount != null ? Number(area.roomCount) : null
    return (area.finishIds || []).flatMap((finishId) => {
      const finish = category.finishes.find((option) => option.serviceId === finishId)
      if (!finish) return []

      const subtotalDA =
        finish.rateDAperSqm && surfaceSqm ? Math.round(finish.rateDAperSqm * surfaceSqm) : null

      return [{
        categoryId: category.id,
        categoryLabel: category.label,
        serviceId: finish.serviceId,
        serviceName: finish.displayName || finish.name,
        technicalName: finish.technicalName,
        measurementType: area.measurementType,
        surfaceSqm,
        roomCount,
        rateDAperSqm: finish.rateDAperSqm,
        subtotalDA,
        quoteRequired: subtotalDA === null,
      }]
    })
  })
