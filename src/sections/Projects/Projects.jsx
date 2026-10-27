const projects = [
  {
    title: 'Villa contemporaine',
    type: 'Résidentiel',
    description: 'Des tons neutres et des finitions sur mesure pour une atmosphère élégante et apaisante.',
    image:
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
  },
  {
    title: 'Studio-boutique',
    type: 'Professionnel',
    description: 'Un espace de travail raffiné, conçu pour accueillir les clients et favoriser la productivité.',
    image:
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80',
  },
  {
    title: 'Appartement familial',
    type: 'Rénovation intérieure',
    description: 'Des matières chaleureuses et des solutions pratiques pour un intérieur élégant au quotidien.',
    image:
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80',
  },
]

const Projects = () => {
  return (
    <section id="projects" className="bg-white px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex items-end justify-between gap-4">
          <div>
            <p className="mb-3 text-xl font-semibold uppercase tracking-[0.2em] text-[var(--moss)]">
              Nos projets
            </p>
            <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">Quelques réalisations</h2>
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project.title}
              className="overflow-hidden rounded-3xl bg-white shadow-lg shadow-slate-200/60 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="h-72 overflow-hidden">
                <img
                  src={project.image}
                  alt={project.title}
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
              </div>

              <div className="p-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
                  {project.type}
                </p>
                <h3 className="text-2xl font-bold text-gray-900">{project.title}</h3>
                <p className="mt-3 text-gray-600">{project.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Projects
