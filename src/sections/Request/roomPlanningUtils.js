export const roomTypes = [
  { value: 'chambre', label: 'Chambre' },
  { value: 'salon', label: 'Salon' },
  { value: 'cuisine', label: 'Cuisine' },
  { value: 'salle-de-bain', label: 'Salle de bain' },
  { value: 'autre', label: 'Autre' },
]

export const serviceTypes = [
  { value: 'murs', label: 'Murs' },
  { value: 'plafond', label: 'Plafond' },
  { value: 'sol', label: 'Sol' },
]

// Donne automatiquement un nom à chaque pièce : "Chambre 1", "Chambre 2", "Salon 1"…
export const withAutoNames = (rooms) => {
  const seen = {}
  return rooms.map((room) => {
    seen[room.type] = (seen[room.type] || 0) + 1
    const label = roomTypes.find((type) => type.value === room.type)?.label || 'Autre pièce'
    return { ...room, name: `${label} ${seen[room.type]}` }
  })
}