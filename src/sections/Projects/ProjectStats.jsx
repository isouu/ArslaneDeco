
import { useEffect, useRef, useState } from 'react';

const STAT_KEYS = [
  { key: 'projects', label: 'Projets réalisés' },
  { key: 'years', label: "Années d'expérience" },
  { key: 'cities', label: 'Villes couvertes' },
  { key: 'clients', label: 'Clients satisfaits' },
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

function StatItem({ label, target, active, isLast,isFirst}) {
  const value = useCountUp(Number(target) || 0, active);

  return (
      <div
        className={`w-1/2 text-center md:w-1/4 ${
          !isLast ? 'md:border-r md:border-gray-200' : ''
        }`}
      >
    
      <div className="text-[2.6rem] font-semibold tracking-tight text-gray-900 sm:text-2xl xl:text-6xl">
        {isFirst && '+'}{value}
      </div>

      <p className="mt-1 text-xs font-medium uppercase tracking-[0.15em] text-gray-500 sm:text-sm">
        {label}
      </p>
    </div>
  );
}

export default function ProjectStats({ stats }) {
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

  if (!stats) return null;

  return (
    <div
      ref={ref}
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12 lg:px-8"
    >
      <div className="flex flex-wrap items-center justify-around gap-y-8">
        {STAT_KEYS.map(({ key, label }, index) => (
          <StatItem
            key={key}
            label={label}
            target={stats[key]}
            active={started}
            isLast={index === STAT_KEYS.length - 1}
            isFirst={index === 0}
          />
        ))}
      </div>
    </div>
  );
}
