import { services } from './servicesData'
import ServiceGroup from './ServiceGroup'

const Services = () => (
  <section id="services" className="bg-white px-6 py-20">
    <div className="mx-auto max-w-7xl">
      <header className="mb-14 text-center">
        <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-[var(--moss)]">
          Nos prestations
        </p>
        <h2 className="text-3xl font-bold tracking-wide text-[#3B2D0E] md:text-4xl">
          Des finitions pour chaque espace
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[#5C4A1E]">
          Peinture et décoration réalisées avec soin pour révéler le potentiel de vos espaces.
        </p>
      </header>

      {services.map((service) => (
        <ServiceGroup key={service.id} {...service} />
      ))}
    </div>
  </section>
)

export default Services