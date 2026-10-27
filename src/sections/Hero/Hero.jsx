import { Link } from 'react-router-dom'
import SocialMedia from '@/components/default/SocialMedia'
import ShinyText from "@/components/ShinyText";
import { ArrowRight } from 'lucide-react'


const heroImage = '/assets/heroimg.jpg'
const heroBackground = '/assets/hero.png'

const Hero = () => {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-cover bg-center bg-no-repeat py-20 lg:py-28"
      style={{ backgroundImage: `url(${heroBackground})` }}
    >
      <div className="absolute inset-0 bg-white/50" aria-hidden="true" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div className="mx-auto max-w-xl space-y-10 text-center lg:mx-0 lg:text-left">
          <p className="mb-6 inline-flex items-center text-[10px] font-semibold uppercase tracking-[0.25em] text-gray-800  sm:text-xs">
            Peinture • Décoration • Rénovation
          </p>

         
          
          <h1 className="animate-fadeUp mb-6 font-heading text-5xl font-extrabold leading-[1.1] tracking-tight text-[var(--text)]">
            L&apos;art de perfection{' '}

            <ShinyText
              text="Murale"
              color="#C4992C"
              shineColor="#FFF3D1"
              speed={2}
              shineWidth={40}
              softness={0.8}
              trigger="loop"
              className="font-script text-5xl tracking-normal font-bold px-1 sm:text-6xl"
            />

            {' '}et du{' '}
             design .
          </h1>



          <p className="mt-7 max-w-lg text-base leading-7 text-gray-700 md:text-lg md:leading-8">
            L’élégance des couleurs, la finesse des finitions et l’art du détail pour sublimer vos espaces.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
         
          {/*demonder un devis button*/}
            <Link
              to="/demander-un-devis"
              className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-xl border border-[#b38b25] bg-[#C4992C] px-6 py-3 text-xl font-semibold text-white shadow-lg transition duration-200 hover:bg-[#ad8625]"
            >
              <span className="absolute inset-0 animate-shine bg-gradient-to-r from-transparent via-[#FFF3D1]/70 to-transparent" />

              <span className="relative z-10">
                 votre projet
              </span>

              <ArrowRight
                size={22}
                className="relative z-10 transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>

          </div>
          {/* Social media icons */}
          <SocialMedia size="sm" className="mt-6 border-t border-gray-200/70 pt-6" />
        </div>

        <div className="flex justify-center lg:justify-end">
          {/*hero Image */}
        <img
          src={heroImage}
          alt="Travaux de peinture et de décoration"
          className="h-110 w-full max-w-md object-cover object-center md:object-right"
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent, black 1%, black 95%, transparent), linear-gradient(to bottom, transparent, black 2%, black 95%, transparent)",
            WebkitMaskComposite: "source-in",
            maskImage:
              "linear-gradient(to right, transparent, black 1%, black 95%, transparent), linear-gradient(to bottom, transparent, black 1%, black 95%, transparent)",
            maskComposite: "intersect",
          }}
        />
        </div>
      </div>
    </section>
  )
}

export default Hero
