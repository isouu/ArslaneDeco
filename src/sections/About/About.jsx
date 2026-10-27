const heroImage = '/assets/hero2.jpg'

const values = [
  {
    number: '01',
    title: 'Précision',
    description: 'Chaque détail compte pour un résultat soigné.',
  },
  {
    number: '02',
    title: 'Qualité',
    description: 'Des matériaux adaptés et un travail rigoureux.',
  },
  {
    number: '03',
    title: 'Finitions',
    description: 'Des finitions propres, harmonieuses et durables.',
  },
]

const About = () => {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-gradient-to-b from-white via-neutral-50/50 to-white px-6 py-24 md:py-32"
    >
      {/* Subtle decorative background glow for modern luxury feel */}
      <div className="absolute top-1/2 left-0 -translate-y-1/2 -z-10 h-96 w-96 rounded-full bg-[#C4992C]/5 blur-3xl pointer-events-none" />

      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          
          {/* Left: Text and company values */}
          <div className="animate-[fadeIn_0.8s_ease-out]">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-12 bg-[#C4992C]" />
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--moss)]">
                À propos d’ArslaneDecor
              </p>
            </div>

            <h2 className="max-w-xl text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
              Votre intérieur,
              <span className="mt-1.5 block text-[var(--moss)]">
                notre savoir-faire.
              </span>
            </h2>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-gray-600 md:text-lg">
              Chez ArslaneDecor, nous mettons notre savoir-faire et notre précision au 
              service de vos projets pour des finitions soignées, durables et adaptées à
              vos envies.
            </p>

            {/* Company values */}
            <div className="mt-10 grid grid-cols-1 gap-6 border-t border-gray-200/80 pt-8 sm:grid-cols-3">
              {values.map((value) => (
                <div
                  key={value.number}
                  className="group relative rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-md hover:shadow-gray-100"
                >
                  <span className="inline-block text-xs font-bold tracking-widest text-[#C4992C] bg-[#C4992C]/10 px-2.5 py-1 rounded-md">
                    {value.number}
                  </span>

                  <h3 className="mt-3 text-base font-bold text-gray-900 group-hover:text-[var(--moss)] transition-colors">
                    {value.title}
                  </h3>

                  <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
                    {value.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Image with refined framing & glassmorphism caption */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none pt-4 pb-10 lg:py-0">
            {/* Decorative luxury accent frame */}
            <div className="absolute -right-4 -top-4 h-32 w-32 rounded-tr-3xl border-r-2 border-t-2 border-[#C4992C]/60 sm:-right-6 sm:-top-6 pointer-events-none" />

            <div className="relative overflow-hidden rounded-3xl bg-neutral-100 p-2.5 shadow-2xl shadow-gray-200/50">
              <img
                src={heroImage}
                alt="Exemple de réalisation et de finition ArslaneDecor"
                loading="lazy"
                className="h-[360px] w-full rounded-2xl object-cover transition-transform duration-700 ease-out hover:scale-105 sm:h-[440px]"
              />
            </div>

            {/* Glassmorphism Image caption card */}
            <div className="absolute bottom-0 left-6 right-6 rounded-2xl border border-white/40 bg-white/90 p-5 shadow-xl backdrop-blur-md sm:left-12 sm:right-12">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C4992C]" />
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C4992C]">
                  ArslaneDecor
                </p>
              </div>
              <p className="mt-1 text-sm font-semibold text-gray-900 sm:text-base">
                Le souci du détail, à chaque étape.
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}

export default About