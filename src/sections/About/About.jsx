
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

const About = () => {
  return (
    <section
      id="about"
      className="bg-[#F4F4F4] px-6 py-16 md:py-20"
    >
      <div className="mx-auto max-w-7xl">

        {/* Main content */}
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-6">

          {/* Introduction */}
          <div className="lg:col-start-1 lg:row-start-1">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#947A4A]">
              À propos d'ArslaneDécor
            </span>

            <h2 className="mt-4 max-w-xl text-3xl font-bold leading-tight tracking-tight text-[#252525] sm:text-4xl lg:text-[46px]">
              Transformez vos espaces,
              <span className="block text-[#947A4A]">
                notre savoir-faire.
              </span>
            </h2>

            <p className="mt-5 max-w-lg text-base leading-8 text-[#686868]">
              ArslaneDécor vous accompagne dans vos projets de peinture
              et de décoration intérieure. Notre priorité : vous offrir
              des réalisations soignées, des finitions de qualité et
              un résultat à la hauteur de vos attentes.
            </p>

          </div>
          
          {/* Call to action */}
          <div className="lg:col-start-1 lg:row-start-2">
            <p className="mb-4 text-2xl font-semibold  text-[#252525]">
              Votre projet commence ici !
            </p>

            <Link
              to="/demander-un-devis"
              className="group inline-flex items-center gap-3 rounded-lg bg-[#C4992C] px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-300 hover:bg-[#A77F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4992C] focus-visible:ring-offset-2"
            >
              Demander un devis
              <ArrowUpRight
                size={17}
                className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Image */}
          <div className="relative lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="aspect-[5/4] overflow-hidden rounded-xl bg-[#EAE8E2]">
              <img
                src="/assets/about.webp"
                alt="Projet de peinture et décoration intérieure"
                className="h-full w-full object-cover"
              />
            </div>

            {/* Image caption */}
            <div className="absolute -bottom-4 right-4 rounded-lg bg-white/90 px-5 py-4 shadow-md sm:right-6">
              <p className="text-sm font-semibold text-[#252525]">
                L'exigence du détail
              </p>
              <p className="mt-1 text-xs text-[#777777]">
                Dans chaque réalisation
              </p>
            </div>
          </div>


        </div>
      </div>
    </section>
  )
}

export default About
