import { Link } from 'react-router-dom'
import { ArrowRight, Brush, Home, Paintbrush, Sparkles } from 'lucide-react'
import SocialMedia from '@/components/default/SocialMedia'
import ShinyText from '@/components/ShinyText'

const heroImage = '/assets/arslane.webp'
const heroBackground = '/assets/hero.webp'

/* Couleurs du site : or #C4992C · or clair #FFF3D1 · texte foncé var(--text) */
const services = [
  { icon: Paintbrush, label: 'Peinture' },
  { icon: Brush, label: 'Art mural' },
  { icon: Home, label: 'Rénovation' },
]

const Hero = () => {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-cover bg-center bg-no-repeat py-16 sm:py-20 lg:py-28"
      style={{ backgroundImage: `url(${heroBackground})` }}
    >
      {/* Voile doux + halos de lumière */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/75 via-white/55 to-[#FFF3D1]/60" aria-hidden="true" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-10 size-80 rounded-full bg-[#C4992C]/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-0 size-96 rounded-full bg-[#FFF3D1] blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        {/* Colonne texte : carte en verre */}
        <div className="mx-auto w-full max-w-xl rounded-[2rem] border border-white/50 p-6 text-center shadow-2xl shadow-[#C4992C]/10 backdrop-blur-xl sm:p-10 lg:mx-0 lg:text-left">
          <h1 className="animate-fadeUp mt-6 font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-[var(--text)] sm:text-5xl">
            L&apos;art de perfection{' '}
            <ShinyText
              text="Murale"
              color="#C4992C"
              shineColor="#FFF3D1"
              speed={2}
              shineWidth={40}
              softness={0.8}
              trigger="loop"
              className="font-script text-5xl font-bold tracking-normal px-1 sm:text-6xl"
            />{' '}
            et du design.
          </h1>

          <p className="mt-6 max-w-lg text-base leading-7 text-gray-700 md:text-lg md:leading-8 lg:mx-0">
            L’élégance des couleurs, la finesse des finitions et l’art du détail pour sublimer vos espaces.
          </p>

          {/* Services */}
          <ul className="mt-6 flex flex-wrap justify-center gap-2 lg:justify-start">
            {services.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-3.5 py-1.5 text-xs font-semibold text-gray-800 shadow-sm backdrop-blur"
              >
                <Icon size={14} className="text-[#C4992C]" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>

          {/* Bouton devis */}
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
            <Link
              to="/demander-un-devis"
              className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-2xl border border-[#b38b25] bg-gradient-to-r from-[#C4992C] to-[#D9B253] px-7 py-3.5 text-lg font-semibold text-white shadow-xl shadow-[#C4992C]/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4992C]"
            >
              <span className="absolute inset-0 animate-shine bg-gradient-to-r from-transparent via-[#FFF3D1]/70 to-transparent" />
              <span className="relative z-10">Votre projet</span>
              <ArrowRight
                size={22}
                className="relative z-10 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          <SocialMedia size="sm" className="mt-8 border-t border-[#C4992C]/20 pt-6" />
        </div>

        {/* Colonne image : fondu doux + légende en verre */}
        <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:ml-auto">
          <div aria-hidden="true" className="absolute -inset-3 rounded-[2.5rem] bg-gradient-to-br from-[#C4992C]/30 via-transparent to-[#FFF3D1] blur-xl" />

          <figure className="relative overflow-hidden rounded-[2rem] border border-white/70 shadow-2xl shadow-[#C4992C]/20 ring-1 ring-[#C4992C]/20">
            <img
              src={heroImage}
              alt="Travaux de peinture et de décoration"
              className="h-[420px] w-full object-cover object-center sm:h-[480px]"
            />
            {/* Fondu progressif vers le bas pour une transition douce */}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#2B2108]/80 via-[#2B2108]/10 to-transparent" />

            <figcaption className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/30 bg-white/15 p-5 text-white shadow-xl backdrop-blur-md">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFF3D1]">ArslaneDécor</p>
              <p className="mt-1.5 text-lg font-semibold leading-snug sm:text-xl">
                Des finitions soignées. Des espaces sublimés.
              </p>
              <span className="mt-3 block h-1 w-12 rounded-full bg-[#C4992C]" aria-hidden="true" />
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

export default Hero