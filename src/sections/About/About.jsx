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
];
const About = () => {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-linear-to-b from-white via-neutral-50/50 to-white px-6 py-24 md:py-32"
    >
      {/* Subtle decorative background glow for modern luxury feel */}
      <div className="absolute top-1/2 left-0 -translate-y-1/2 -z-10 h-96 w-96 rounded-full bg-[#C4992C]/5 blur-3xl pointer-events-none" />

      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">

          {/* Left: Text */}
          <div className="animate-[fadeIn_0.8s_ease-out]">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-12 bg-[#C4992C]" />
              <p className="text-xs font-bold uppercase tracking-[0.25em]  text-[#C4992C] text-var(--moss)">
                À propos d’ArslaneDecor
              </p>
            </div>

            <h2 className="max-w-xl text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
              Votre intérieur,
              <span className="mt-1.5 block text-[#604606]">
                notre savoir-faire.
              </span>
            </h2>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-gray-600 md:text-lg">
              Chez ArslaneDecor, nous mettons notre savoir-faire et notre précision au
              service de vos projets pour des finitions soignées, durables et adaptées à
              vos envies.
            </p>
          </div>

          {/* Right: Company values (borderless, big numerals) */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <ul className="relative flex flex-col gap-10">
              {/* Vertical gold guide line */}
              <span
                aria-hidden="true"
                className="absolute bottom-4 left-[2.1rem] top-4 w-px bg-linear-to-b from-[#C4992C]/60 via-[#C4992C]/20 to-transparent" />

              {values.map((value) => (
                <li key={value.number} className="group relative flex items-start gap-6">
                  {/* Big numeral on a clean white dot, no box */}
                  <span className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-xl font-extrabold tabular-nums transition-transform duration-300 group-hover:scale-110 shadow-[0_0_0_10px_#fff,0_12px_24px_-4px_rgba(196,153,44,0.35)] group-hover:shadow-[0_0_0_10px_#fff,0_16px_28px_-4px_rgba(196,153,44,0.5)]">
                    <span className="bg-linear-to-br from-[#C4992C] to-[#3a2a0a] bg-clip-text text-transparent">
                      {value.number}
                    </span>
                  </span>

                  <div className="pt-2">
                    <h3 className="text-2xl font-bold text-gray-900 transition-colors group-hover:text-var(--moss)">
                      {value.title}
                    </h3>
                    <p className="mt-1.5 max-w-sm text-base leading-relaxed text-gray-600">
                      {value.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
export default About;
