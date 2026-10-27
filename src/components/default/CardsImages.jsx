const unsplashImage = (photoId) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=85`

const cardsImageSettings = {
  satine: {
    src: unsplashImage('photo-1616486338812-3dadae4b4ace'),
    alt: 'Exemple de finition satinée sur un mur intérieur',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  monocouche: {
    src: unsplashImage('photo-1600566753086-00f18fb6b3ea'),
    alt: 'Exemple de finition monocouche sur une façade',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  griffer: {
    src: unsplashImage('photo-1600566753190-17f0baa2a6c3'),
    alt: 'Exemple de finition extérieure texturée',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  stico: {
    src: '/assets/stu1.jpg',
    alt: 'Exemple de finition Stucco sur un mur',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  travertino: {
    src: unsplashImage('photo-1600210492486-724fe5c67fb0'),
    alt: 'Exemple de finition effet travertin aspect pierre',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  seta: {
    src: '/assets/seta1.jpg',
    alt: 'Exemple de finition Seta aux reflets soyeux',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  sable: {
    src: unsplashImage('photo-1600607687939-ce8a6c25118c'),
    alt: 'Exemple de finition murale à texture sablée',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  moulure: {
    src: unsplashImage('photo-1600566753190-17f0baa2a6c3'),
    alt: 'Exemple de moulures décoratives murales',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  'epoxy-industriel': {
    src: unsplashImage('photo-1600607687920-4e2a09cf159d'),
    alt: 'Exemple de sol avec revêtement époxy',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  'epoxy-marbre': {
    src: unsplashImage('photo-1600607687939-ce8a6c25118c'),
    alt: 'Exemple de sol en résine effet marbre',
    objectPosition: 'center',
    objectFit: 'cover',
    aspectRatio: '4 / 3',
  },
  'beton-cire': {
    src: unsplashImage('photo-1600566753086-00f18fb6b3ea'),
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
        <span aria-hidden="true" className="block size-full bg-[var(--soft)]/40" />
      )}
    </span>
  )
}

export default CardsImages
