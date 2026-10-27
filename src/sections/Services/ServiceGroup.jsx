import {Carousel,CarouselContent,CarouselItem,CarouselPrevious,CarouselNext,} from '@/components/ui/carousel'
import FinishCard from './FinishCard'

const arrowClass =
  'static size-11 translate-y-0 rounded-full border-[#C4992C] bg-[#FFF3D1] text-[#6B5110] ' +
  'transition hover:bg-[#C4992C] hover:text-white ' +
  'focus-visible:ring-2 focus-visible:ring-[#C4992C] focus-visible:ring-offset-2 ' +
  'disabled:border-[#C4992C]/30 disabled:bg-transparent disabled:text-[#C4992C]/40'

const ServiceGroup = ({ title, description, finishes }) => {
  return (
    <section className="mt-20 first:mt-0">
      <Carousel
        opts={{ align: 'start', slidesToScroll: 1 }}
        className="w-full"
        aria-label={`${title} finishes`}
      >
        {/* Heading row: text left, arrows right */}
        <header className="mb-8 flex items-end justify-between gap-6 border-b border-[#C4992C]/40 pb-5">
          <div className="max-w-2xl">
            
          {/* Title and description */}
            <h3
            className="inline-flex items-center gap-4 text-3xl font-extrabold tracking-wide text-[#674d0d] md:text-3xl"
            >
            <span className="h-9 w-1.5 rounded-full bg-[#8b6a15] shadow-[0_2px_8px_rgba(139,106,21,0.45)]" />
            {title}
            </h3>

            <p className="mt-3 ps-5 text-base leading-7 text-[#5C4A1E]">
              {description}
            </p>
          </div>
          {/* Carousel arrows */}
        <div className="hidden shrink-0 gap-2 lg:flex">
        <CarouselPrevious className={arrowClass} />
        <CarouselNext className={arrowClass} />
        </div>
          
        </header>

        {/* Finishes */}
        <CarouselContent className="-ml-5 py-3">
          {finishes.map((finish) => (
            <CarouselItem
              key={finish.name}
              className="basis-[88%] pl-5 sm:basis-1/2 lg:basis-1/3"
            >
              <div className="h-full">
                <FinishCard {...finish} />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </section>
  )
}

export default ServiceGroup