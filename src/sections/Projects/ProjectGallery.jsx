
import { useEffect, useRef, useState } from 'react';
import ProjectCard from './ProjectCard';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--moss)] focus-visible:ring-offset-2';

const LAYOUT = {
  masonry: 'columns-1 sm:columns-2 lg:columns-3 gap-6',
  grid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6',
};

const ITEM_CLASS = {
  masonry: 'mb-6 break-inside-avoid',
  grid: '',
};

const MASONRY_ASPECTS = [
  'aspect-[4/5]',
  'aspect-[4/3]',
  'aspect-square',
  'aspect-[3/4]',
];

const GRID_ASPECT = 'aspect-[4/3]';

const SKELETON_IDS = [
  'sk-1',
  'sk-2',
  'sk-3',
  'sk-4',
  'sk-5',
  'sk-6',
];

const MAX_DELAY_MS = 600;
const STEP_MS = 100;

function StaggerItem({ delay, className, children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
      className={`${className} transition duration-500 ease-out motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:opacity-100 ${
        shown
          ? 'translate-y-0 opacity-100'
          : 'translate-y-6 opacity-0'
      }`}
    >
      {children}
    </div>
  );
}

export default function ProjectGallery({
  projects,
  loading,
  error,
  onRetry,
  view,
  filter,
  onOpen,
}) {
  const status = loading
    ? 'Loading projects...'
    : !error
      ? `${projects.length} projects found`
      : '';

  let content;

  if (loading) {
    content = (
      <div className={LAYOUT.grid}>
        {SKELETON_IDS.map((id) => (
          <div
            key={id}
            className={`${GRID_ASPECT} animate-pulse rounded-2xl bg-gray-200 motion-reduce:animate-none`}
          />
        ))}
      </div>
    );
  } else if (error) {
    content = (
      <div
        role="alert"
        className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl bg-[var(--bg)] p-8 text-center"
      >
        <p className="text-gray-700">
          Something went wrong while loading projects. Please try again.
        </p>

        <button
          type="button"
          onClick={onRetry}
          className={`rounded-full bg-[var(--cta)] px-6 py-3 font-semibold text-white transition-colors hover:bg-[var(--cta-hover)] ${FOCUS}`}
        >
          Try Again
        </button>
      </div>
    );
  } else if (projects.length === 0) {
    content = (
      <div className="mx-auto max-w-md rounded-2xl bg-[var(--bg)] p-8 text-center">
        <p className="text-lg font-semibold text-gray-900">
          No projects found
        </p>

        <p className="mt-2 text-gray-600">
          There are no projects in this category yet.
        </p>
      </div>
    );
  } else {
    content = (
      <div key={filter} className={LAYOUT[view]}>
        {projects.map((project, i) => (
          <StaggerItem
            key={project.id}
            delay={Math.min((i % 6) * STEP_MS, MAX_DELAY_MS)}
            className={ITEM_CLASS[view]}
          >
            <ProjectCard
              project={project}
              aspectClass={
                view === 'masonry'
                  ? MASONRY_ASPECTS[i % MASONRY_ASPECTS.length]
                  : GRID_ASPECT
              }
              onOpen={onOpen}
            />
          </StaggerItem>
        ))}
      </div>
    );
  }

  return (
    <div aria-live="polite" aria-busy={loading}>
      <p className="sr-only">{status}</p>
      {content}
    </div>
  );
}
