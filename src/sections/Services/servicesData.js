const imageUrl = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`

export const services = [
  {
    id: 'interieur',
    title: 'Décoration intérieure',
    description:
      'Des finitions soignées pour créer un intérieur harmonieux, lumineux et à votre image.',
    finishes: [
      {
        name: 'Satiné',
        description: 'Une finition lumineuse et facile à entretenir pour les murs du quotidien.',
        image: imageUrl('photo-1600607687939-ce8a6c25118c'),
      },
      {
        name: 'Peinture décorative',
        description: 'Des effets de matière et de couleur pour donner du caractère à vos murs.',
        image: imageUrl('photo-1616486338812-3dadae4b4ace'),
      },
      {
        name: 'Finitions intérieures',
        description: 'Des teintes et textures choisies pour mettre en valeur votre espace.',
        image: imageUrl('photo-1600607687920-4e2a09cf159d'),
      },
    ],
  },
  {
    id: 'exterieur',
    title: 'Décoration extérieure',
    description:
      'Des façades protégées et mises en valeur grâce à des finitions adaptées à l’extérieur.',
    finishes: [
      {
        name: 'Mono-couche',
        description: 'Une finition uniforme qui protège la façade des agressions extérieures.',
        image: imageUrl('photo-1600607687939-ce8a6c25118c'),
      },
      {
        name: 'Griffer',
        description: 'Un aspect texturé élégant qui apporte relief et personnalité aux murs.',
        image: imageUrl('photo-1600566753190-17f0baa2a6c3'),
      },
    ],
  },
  {
    id: 'sols',
    title: 'Décoration des sols',
    description:
      'Des revêtements décoratifs résistants pour des sols uniques et faciles à vivre.',
    finishes: [
      {
        name: 'Époxy simple',
        description: 'Une surface lisse, résistante et facile à nettoyer.',
        image: imageUrl('photo-1600566753086-00f18fb6b3ea'),
      },
      {
        name: 'Époxy décoratif',
        description: 'Des effets et des couleurs personnalisés pour un sol remarquable.',
        image: imageUrl('photo-1618221195710-dd6b41faaea6'),
      },
      {
        name: 'Époxy résine marbre',
        description: 'Un effet marbré profond et brillant, réalisé sur mesure.',
        image: imageUrl('photo-1600607687939-ce8a6c25118c'),
      },
      {
        name: 'Béton ciré',
        description: 'Une finition minérale contemporaine, sobre et sans joint apparent.',
        image: imageUrl('photo-1600210492486-724fe5c67fb0'),
      },
    ],
  },
  {
    id: 'interieur-plus',
    title: 'Décoration intérieure +',
    description:
      'Des finitions décoratives qui apportent texture, caractère et élégance à vos espaces.',
    finishes: [
      {
        name: 'Stico',
        description: 'Une finition texturée au relief subtil et au caractère affirmé.',
        image: imageUrl('photo-1616486338812-3dadae4b4ace'),
      },
      {
        name: 'Travertino',
        description: 'Un effet pierre élégant, inspiré des matières naturelles.',
        image: imageUrl('photo-1600607687920-4e2a09cf159d'),
      },
      {
        name: 'Seta',
        description: 'Des reflets délicats et soyeux pour une ambiance lumineuse.',
        image: imageUrl('photo-1600210492486-724fe5c67fb0'),
      },
      {
        name: 'Sablé',
        description: 'Une texture douce et nuancée qui apporte profondeur aux murs.',
        image: imageUrl('photo-1600607687939-ce8a6c25118c'),
      },
      {
        name: 'Moulure',
        description: 'Des détails architecturaux pour souligner l’élégance de vos espaces.',
        image: imageUrl('photo-1600566753190-17f0baa2a6c3'),
      },
    ],
  },
]