
import { useMemo, useRef } from 'react';
import ProjectCard from './ProjectCard';

const LATEST_COUNT = 5;

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--moss)] focus-visible:ring-offset-2';

const ARROW_BTN =
  'flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-800 shadow-sm transition-colors hover:border-[color:var(--moss)]';

function ChevronPrev() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function ChevronNext() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export default function ProjectCarousel({ projects}) {
  const scrollerRef = useRef(null);

  const latest = useMemo(
    () =>
      [...projects]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        )
        .slice(0, LATEST_COUNT),
    [projects]
  );

  const scrollByPage = (direction) => {
    const scroller = scrollerRef.current;

    if (!scroller) return;

    const sign = direction === 'next' ? 1 : -1;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    scroller.scrollBy({
      left: sign * scroller.clientWidth * 0.8,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  if (latest.length === 0) return null;

  return (
    <section aria-labelledby="latest-projects-title">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h3
          id="latest-projects-title"
          className="text-2xl font-bold text-gray-900"
        >
          Latest Projects
        </h3>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => scrollByPage('prev')}
            aria-label="Scroll to previous projects"
            className={`${ARROW_BTN} ${FOCUS}`}
          >
            <ChevronPrev />
          </button>

          <button
            type="button"
            onClick={() => scrollByPage('next')}
            aria-label="Scroll to more projects"
            className={`${ARROW_BTN} ${FOCUS}`}
          >
            <ChevronNext />
          </button>
        </div>
      </div>

      <ul
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-4 pt-1 motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {latest.map((project) => (
          <li
            key={project.id}
            className="w-64 shrink-0 snap-start sm:w-72"
          >
            <ProjectCard
              project={project}
              aspectClass="aspect-[4/3]"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
