const cardsImageSettings = {
  satine: {
    src: '/assets/interieur/satine-1.webp',
    alt: 'Exemple de finition satinée sur un mur intérieur',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  monocouche: {
    src: '/assets/exterieur/mono-couche.webp',
    alt: 'Exemple de finition monocouche sur une façade',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  griffer: {
    src: '/assets/exterieur/griffer.webp',
    alt: 'Exemple de finition extérieure texturée',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  stico: {
    src: '/assets/interieurplus/stucco.webp',
    alt: 'Exemple de finition Stucco sur un mur',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  travertino: {
    src: '/assets/interieurplus/travertino.webp',
    alt: 'Exemple de finition effet travertin aspect pierre',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  seta: {
    src: '/assets/interieurplus/seta.webp',
    alt: 'Exemple de finition Seta aux reflets soyeux',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  sable: {
    src: '/assets/interieurplus/sablé.webp',
    alt: 'Exemple de finition murale à texture sablée',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  khayal: {
    src: '/assets/interieurplus/khayal.webp',
    alt: 'Exemple de finition décorative Khayal',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  cita: {
    src: '/assets/interieurplus/khayal.webp',
    alt: 'Exemple de finition décorative',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  moulure: {
    src: '/assets/interieurplus/molour.webp',
    alt: 'Exemple de moulures décoratives murales',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  'epoxy-industriel': {
    src: '/assets/sols/epoxy-simple.webp',
    alt: 'Exemple de sol avec revêtement époxy',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  'epoxy-decoratif': {
    src: '/assets/sols/epoxy-decoratif.webp',
    alt: 'Exemple de finition époxy décorative',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  'epoxy-marbre': {
    src: '/assets/sols/epoxy-resine-marbre.webp',
    alt: 'Exemple de sol en résine effet marbre',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  'beton-cire': {
    src: '/assets/sols/beton-cire.webp',
    alt: 'Exemple de finition en béton ciré',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
}

const CardsImages = ({ serviceId }) => {
  const settings = cardsImageSettings[serviceId]

  return (
    <span
      className="block w-full overflow-hidden bg-[var(--bg)]"
      style={{ aspectRatio: settings?.aspectRatio || '4 / 3' }}
    >
      {settings ? (
        <img
          src={settings.src}
          alt={settings.alt}
          loading="lazy"
          className="size-full"
          style={{ objectFit: settings.objectFit, objectPosition: settings.objectPosition }}
        />
      ) : (
        <img
          src="/assets/interieurplus/khayal.webp"
          alt="Exemple de finition décorative"
          loading="lazy"
          className="size-full object-cover"
        />
      )}
    </span>
  )
}

export default CardsImages
