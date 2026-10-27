// src/sections/Projects/projectsData.js
const PROJECTS = [
  {
    id: 'villa-moderne-interieur',
    category: 'interieur',
    city: 'Annaba',
    featured: true,
    createdAt: '2025-09-12T09:00:00.000Z',
    images: ['/assets/first.jpg'],
    title: 'Finition intérieure moderne',
    type: 'Peinture intérieure',
  },
  {
    id: 'villa-moderne-exterieur',
    category: 'exterieur',
    city: 'Annaba',
    featured: false,
    createdAt: '2025-09-11T09:00:00.000Z',
    images: ['/images/projects/facade-villa.jpg'],
    title: 'Façade de villa moderne',
    type: 'Peinture extérieure',
  },
  {
    id: 'salon-appartement-bba',
    category: 'interieur',
    city: 'Bordj Bou Arréridj',
    featured: false,
    createdAt: '2025-07-03T09:00:00.000Z',
    images: ['/images/projects/salon-1.jpg'],
    title: "Salon d'appartement",
    type: 'Décoration intérieure',
  },
  {
    id: 'sol-epoxy-showroom',
    category: 'sols',
    city: 'Sétif',
    featured: false,
    createdAt: '2025-05-20T09:00:00.000Z',
    images: ['/images/projects/sol-1.jpg'],
    title: 'Sol époxy pour showroom',
    type: 'Revêtement de sol',
  },
];


const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The ONLY place that knows where the data comes from.
 * Later: replace the body with `const res = await fetch('/api/projects'); return res.json();`
 */
export async function getProjects() {
  await wait(600); // artificial delay to test the loading state
  return PROJECTS.map((project) => ({ ...project }));
}

export async function getStats() {
  await wait(600);
  return { ...STATS };
}