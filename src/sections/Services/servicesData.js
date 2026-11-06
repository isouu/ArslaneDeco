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
          name: 'Satiné Lumineux',
          description: 'Une finition lumineuse et facile à entretenir, idéale pour les pièces de vie.',
          image: '/assets/interieur/satine-1.webp',
        },
        {
          name: 'Satiné Doux',
          description: 'Un fini doux et délicat, aux reflets discrets qui adoucissent la lumière.',
          image: '/assets/interieur/satine-2.webp',
        },
        {
          name: 'Satiné Élégant',
          description: 'Une finition élégante et moderne, résistante et au rendu soigné.',
          image: '/assets/interieur/satine-3.webp',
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
        image: '/assets/exterieur/mono-couche.webp',
      },
      {
        name: 'Griffer',
        description: 'Un aspect texturé élégant qui apporte relief et personnalité aux murs.',
        image: '/assets/exterieur/griffer.webp',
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
        image: '/assets/sols/epoxy-simple.webp',
      },
      {
        name: 'Époxy décoratif',
        description: 'Des effets et des couleurs personnalisés pour un sol remarquable.',
        image: '/assets/sols/epoxy-decoratif.webp',
      },
      {
        name: 'Époxy résine marbre',
        description: 'Un effet marbré profond et brillant, réalisé sur mesure.',
        image: '/assets/sols/epoxy-resine-marbre.webp',
      },
      {
        name: 'Béton ciré',
        description: 'Une finition minérale contemporaine, sobre et sans joint apparent.',
        image: '/assets/sols/beton-cire.webp',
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
        name: 'Stucco',
        description: 'Une finition texturée au relief subtil et au caractère affirmé.',
        image: '/assets/interieurplus/stucco.webp',
      },
      {
        name: 'Travertino',
        description: 'Un effet pierre élégant, inspiré des matières naturelles.',
        image: '/assets/interieurplus/travertino.webp',
      },
      {
        name: 'Seta',
        description: 'Des reflets délicats et soyeux pour une ambiance lumineuse.',
        image: '/assets/interieurplus/seta.webp',
      },
      {
        name: 'Sablé',
        description: 'Une texture douce et nuancée qui apporte profondeur aux murs.',
        image: '/assets/interieurplus/sablé.webp',
      },
      {
        name: 'Moulure',
        description: 'Des détails architecturaux pour souligner l’élégance de vos espaces.',
        image: '/assets/interieurplus/molour.webp',
      },
    ],
  },
]
