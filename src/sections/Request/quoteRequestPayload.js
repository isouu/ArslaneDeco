import { serviceTypes } from './roomPlanningUtils.js'

const categoryServices = {
  'interior-walls': 'murs',
  'exterior-walls': 'murs',
  ceilings: 'plafond',
  floors: 'sol',
}

export const createQuoteRequestPayload = ({
  values,
  measurementMode,
  serviceType,
  rooms,
  roomCounts,
  requestedServices = [],
  preferredAvailability,
  photos,
  estimateLines,
  estimatedTotalDA,
  estimateNeedsQuote,
  locale = 'fr',
}) => {
  const known = measurementMode === 'known'
  const projectServices = [...new Set(estimateLines.map((line) => categoryServices[line.categoryId]).filter(Boolean))]
  const activeServices = [...new Set([
    ...(known ? rooms.flatMap((room) => room.services || []) : requestedServices),
    ...projectServices,
  ])]
  const services = serviceTypes.filter(({ value }) => activeServices.includes(value)).map(({ label }) => label)
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phone: values.phone.replace(/\s/g, ''),
    wilaya: values.wilaya.trim(),
    address: values.address.trim(),
    propertyType: values.propertyType,
    projectDetails: values.projectDetails.trim(),
    services: known ? estimateLines.map((line) => line.serviceName) : services,
    projectItems: estimateLines,
    estimatedTotalDA: known ? estimatedTotalDA : 0,
    estimateNeedsQuote: known ? estimateNeedsQuote : true,
    measurementMode,
    serviceType,
    rooms: known ? rooms.map(({ id, type, name, surfaceSqm, services: roomServices }) => ({
      id,
      type,
      name: name.trim(),
      surfaceSqm: surfaceSqm === '' || surfaceSqm == null ? null : Number(surfaceSqm),
      services: roomServices?.length ? roomServices : projectServices,
    })) : [],
    roomCounts: measurementMode === 'unknown'
      ? Object.fromEntries(Object.entries(roomCounts).filter(([key]) => key !== 'otherType').map(([key, value]) => [key, Number(value || 0)]))
      : {},
    preferredAvailability,
    photos,
    language: locale === 'ar' ? 'ar' : 'fr',
  }
}