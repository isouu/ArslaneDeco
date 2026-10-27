const heroImage = '/assets/hero2.jpg'

const About = () => {
  return (
    <section id="about" className="bg-white px-6 py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
      
        <div className="lg:-translate-y-10">
          <p className="mb-3 text-xl font-bold uppercase tracking-[0.2em] text-[var(--moss)]">À propos</p>
          <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">La qualité dans chaque geste. Le souci du détail.</h2>
          <p className="mt-6 text-lg text-gray-600">
           Nous pensons que les meilleurs résultats reposent sur une préparation minutieuse,
          un savoir-faire solide et le souci du détail. Du début à la fin,
          nous mettons notre précision et notre soin au service de vos idées.
          </p>
      
        </div>

        {/* Image */}
        <div className="rounded-4xl bg-linear-to-br from-gray-100 to-[#e8ece8] p-8 shadow-lg">
          <img
            src={heroImage}
            alt="À propos d’ArslaneDecor"
            className="mx-auto rounded-4xl shadow-lg hover:scale-105 transition-transform duration-300  "
          />
        </div>
      </div>
    </section>
  )
}

export default About
