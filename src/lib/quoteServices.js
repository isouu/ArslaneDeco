const projectImage = (photoId) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=85`

export const quoteServiceGroups = [
  {
    label: 'Peinture & préparation',
    services: [
      {
        id: 'peinture-murs',
        name: 'Peinture des murs intérieurs',
        description: 'Des murs rénovés dans les teintes de votre choix.',
        price: 'À partir de 30 000 DA',
        image: projectImage('photo-1600210492486-724fe5c67fb0'),
        examples: [
          projectImage('photo-1600210492486-724fe5c67fb0'),
          projectImage('photo-1600607687939-ce8a6c25118c'),
        ],
      },
      {
        id: 'preparation-murs',
        name: 'Préparation des murs',
        description: 'Fixateur aqueux + enduit + ponçage + fixateur aqueux.',
        price: '550 DA/m²',
        image: projectImage('photo-1600566753086-00f18fb6b3ea'),
        examples: [
          projectImage('photo-1600566753086-00f18fb6b3ea'),
          projectImage('photo-1600566753190-17f0baa2a6c3'),
        ],
      },
      {
        id: 'fourniture',
        name: 'Fourniture et pose',
        description: 'Les matériaux et la pose sont inclus. Le prix final des matériaux est confirmé par le peintre.',
        price: 'Selon devis final du peintre',
        image: projectImage('photo-1600566753086-00f18fb6b3ea'),
        examples: [
          projectImage('photo-1600566753086-00f18fb6b3ea'),
          projectImage('photo-1600566753190-17f0baa2a6c3'),
        ],
      },
    ],
  },
  {
    label: 'Décoration murale',
    services: [
      {
        id: 'satine',
        name: 'Satiné',
        description: 'Une finition douce et lumineuse, facile à entretenir.',
        image: projectImage('photo-1616486338812-3dadae4b4ace'),
        examples: [
          projectImage('photo-1616486338812-3dadae4b4ace'),
          projectImage('photo-1600210492486-724fe5c67fb0'),
        ],
      },
      {
        id: 'peinture-decorative',
        name: 'Peinture décorative',
        description: 'Des effets de matière pour personnaliser vos murs.',
        image: projectImage('photo-1618221195710-dd6b41faaea6'),
        examples: [
          projectImage('photo-1618221195710-dd6b41faaea6'),
          projectImage('photo-1616486338812-3dadae4b4ace'),
        ],
      },
      {
        id: 'monocouche',
        name: 'Mono-couche',
        description: 'Une finition uniforme et protectrice pour vos façades.',
        image: projectImage('photo-1600566753086-00f18fb6b3ea'),
        examples: [
          projectImage('photo-1600566753086-00f18fb6b3ea'),
          projectImage('photo-1600566753190-17f0baa2a6c3'),
        ],
      },
      {
        id: 'griffer',
        name: 'Griffer',
        description: 'Un relief texturé qui donne du caractère aux murs.',
        image: projectImage('photo-1600566753190-17f0baa2a6c3'),
        examples: [
          projectImage('photo-1600566753190-17f0baa2a6c3'),
          projectImage('photo-1616486338812-3dadae4b4ace'),
        ],
      },
      {
        id: 'stico',
        name: 'Stico',
        description: 'Une finition texturée au relief subtil et élégant.',
        price: 'À partir de 2 500 DA/m²',
        image: projectImage('photo-1616486338812-3dadae4b4ace'),
        examples: [
          projectImage('photo-1616486338812-3dadae4b4ace'),
          projectImage('photo-1618221195710-dd6b41faaea6'),
        ],
      },
      {
        id: 'khayal',
        name: 'Khayal',
        description: 'Un décor nuancé qui apporte profondeur et élégance.',
        price: 'À partir de 1 200 DA/m²',
        image: projectImage('photo-1618221195710-dd6b41faaea6'),
        examples: [
          projectImage('photo-1618221195710-dd6b41faaea6'),
          projectImage('photo-1600607687939-ce8a6c25118c'),
        ],
      },
      {
        id: 'sable',
        name: 'Sablé',
        description: 'Une texture minérale douce aux reflets délicats.',
        price: 'À partir de 1 000 DA/m²',
        image: projectImage('photo-1600607687939-ce8a6c25118c'),
        examples: [
          projectImage('photo-1600607687939-ce8a6c25118c'),
          projectImage('photo-1616486338812-3dadae4b4ace'),
        ],
      },
      {
        id: 'cita',
        name: 'Cita',
        description: 'Une finition décorative raffinée et contemporaine.',
        price: 'À partir de 1 200 DA/m²',
        image: projectImage('photo-1600607687920-4e2a09cf159d'),
        examples: [
          projectImage('photo-1600607687920-4e2a09cf159d'),
          projectImage('photo-1618221195710-dd6b41faaea6'),
        ],
      },
      {
        id: 'travertino',
        name: 'Travertino',
        description: 'Un aspect pierre inspiré des matières naturelles.',
        image: projectImage('photo-1600210492486-724fe5c67fb0'),
        examples: [
          projectImage('photo-1600210492486-724fe5c67fb0'),
          projectImage('photo-1600607687920-4e2a09cf159d'),
        ],
      },
      {
        id: 'seta',
        name: 'Seta',
        price: 'À partir de 1 200 DA/m²',
        description: 'Des reflets soyeux pour une ambiance lumineuse.',
        image: projectImage('photo-1600607687939-ce8a6c25118c'),
        examples: [
          projectImage('photo-1600607687939-ce8a6c25118c'),
          projectImage('photo-1616486338812-3dadae4b4ace'),
        ],
      },
      {
        id: 'moulure',
        name: 'Moulure',
        description: 'Des détails architecturaux qui soulignent vos espaces.',
        image: projectImage('photo-1600566753190-17f0baa2a6c3'),
        examples: [
          projectImage('photo-1600566753190-17f0baa2a6c3'),
          projectImage('photo-1600607687920-4e2a09cf159d'),
        ],
      },
    ],
  },
  {
    label: 'Sols & résine',
    services: [
      {
        id: 'epoxy-industriel',
        name: 'Époxy industriel simple',
        description: 'Un revêtement résistant et facile à nettoyer.',
        price: 'À partir de 5 500 DA/m² · fourniture et pose',
        image: projectImage('photo-1600607687920-4e2a09cf159d'),
        examples: [
          projectImage('photo-1600607687920-4e2a09cf159d'),
          projectImage('photo-1600566753086-00f18fb6b3ea'),
        ],
      },
      {
        id: 'epoxy-decoratif',
        name: 'Époxy décoratif',
        description: 'Un sol personnalisé avec des effets et couleurs au choix.',
        image: projectImage('photo-1618221195710-dd6b41faaea6'),
        examples: [
          projectImage('photo-1618221195710-dd6b41faaea6'),
          projectImage('photo-1600607687939-ce8a6c25118c'),
        ],
      },
      {
        id: 'epoxy-marbre',
        name: 'Époxy résine marbre',
        description: 'Un effet marbré brillant, réalisé selon votre projet.',
        price: 'À partir de 7 000 DA/m² · fourniture et pose',
        image: projectImage('photo-1600607687939-ce8a6c25118c'),
        examples: [
          projectImage('photo-1600607687939-ce8a6c25118c'),
          projectImage('photo-1618221195710-dd6b41faaea6'),
        ],
      },
      {
        id: 'beton-cire',
        name: 'Béton ciré',
        description: 'Une finition minérale moderne, sobre et sans joints.',
        price: 'À partir de 2 500 DA/m²',
        image: projectImage('photo-1600566753086-00f18fb6b3ea'),
        examples: [
          projectImage('photo-1600566753086-00f18fb6b3ea'),
          projectImage('photo-1600210492486-724fe5c67fb0'),
        ],
      },
    ],
  },
  {
    label: 'Autre',
    services: [
      {
        id: 'autre',
        name: 'Autre besoin',
        description: 'Vous avez une idée ou une demande particulière ? Parlons-en.',
        image: projectImage('photo-1600566753190-17f0baa2a6c3'),
        examples: [
          projectImage('photo-1600566753190-17f0baa2a6c3'),
          projectImage('photo-1600210492486-724fe5c67fb0'),
        ],
      },
    ],
  },
]
