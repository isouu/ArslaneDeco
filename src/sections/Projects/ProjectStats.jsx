
import { useEffect, useRef, useState } from 'react';
import { Briefcase, CalendarDays, MapPin, Users } from 'lucide-react';

const DEFAULT_STATS = {
  projects: 25,
  years: 5,
  cities: 9,
  clients: 25,
};

const STAT_KEYS = [
  { key: 'projects', label: 'Projets réalisés', Icon: Briefcase },
  { key: 'years', label: "Années d'expérience", Icon: CalendarDays },
  { key: 'cities', label: 'Villes couvertes', Icon: MapPin },
  { key: 'clients', label: 'Clients satisfaits', Icon: Users },
];

const DURATION_MS = 1500;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useCountUp(target, active) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return undefined;

    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }

    let frame;
    let startTime = null;

    const tick = (now) => {
      if (startTime === null) startTime = now;

      const progress = Math.min(
        (now - startTime) / DURATION_MS,
        1
      );

      const eased = 1 - Math.pow(1 - progress, 3);

      setValue(Math.round(target * eased));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [active, target]);

  return value;
}

function StatItem({ label, target, active, isLast, isFirst, Icon }) {
  const value = useCountUp(Number(target) || 0, active);

  return (
    <div className={`min-w-0 text-center ${!isLast ? 'md:border-r md:border-gray-200' : ''}`}>
      <span className="mx-auto mb-3 grid size-10 place-items-center rounded-full bg-white/15 text-[#1b1913] sm:size-11">
        <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="text-4xl font-semibold tracking-tight text-[#282622] sm:text-5xl lg:text-6xl">
        {isFirst && '+'}{value}
      </div>

      <p className="mt-2 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-gray-500 sm:text-sm sm:tracking-[0.15em]">
        {label}
      </p>
    </div>
  );
}

export default function ProjectStats({ stats = DEFAULT_STATS }) {
  const ref = useRef(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const node = ref.current;

    if (!stats || !node) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setStarted(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [stats]);

  return (
    <section
      ref={ref}
      aria-label="Quelques chiffres"
      className=" bg-gradient-to-b from-[#C4992C]/10 to-white"
    >
      <div className="mx-auto grid max-w-full grid-cols-2 gap-y-7 px-4 py-9 sm:px-6 md:grid-cols-4 md:gap-y-0 md:py-12 lg:px-8">
        {STAT_KEYS.map(({ key, label, Icon }, index) => (
          <StatItem
            key={key}
            label={label}
            Icon={Icon}
            target={stats[key] ?? DEFAULT_STATS[key]}
            active={started}
            isLast={index === STAT_KEYS.length - 1}
            isFirst={index === 0}
          />
        ))}
      </div>
    </section>
  );
}
