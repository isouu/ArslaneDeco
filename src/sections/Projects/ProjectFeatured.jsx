import { useState } from 'react';

const PLACEHOLDER = '/assets/first.jpg';

export default function ProjectFeatured({ project}) {
  const [failed, setFailed] = useState(false);

  if (!project) return null;

  const { title, type, city } = project;
  const cover = project.images?.[0];

  const handleImageError = () => {
    setFailed(true);
  };

  return (
    <article className="overflow-hidden rounded-2xl bg-[var(--bg)] shadow-lg shadow-slate-200/60 lg:grid lg:grid-cols-5">
      <div className="relative aspect-[16/10] bg-gray-200 lg:col-span-3 lg:aspect-auto lg:min-h-[420px]">
        <img
          src={failed || !cover ? PLACEHOLDER : cover}
          alt={`${title} — ${type}`}
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover hover:scale-105 transition-transform duration-300"
        />
      </div>

      <div className="flex flex-col justify-center gap-4 p-6 text-start sm:p-10 lg:col-span-2">
        <span className="inline-flex w-fit rounded-full bg-[var(--moss)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
          Projet à la une
        </span>

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
          {type}
        </p>

        <h3 className="text-2xl font-bold text-gray-900 md:text-3xl">
          {title}
        </h3>

        <p className="flex items-center gap-2 text-gray-600">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0 text-[color:var(--moss)]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>

          {city}
        </p>
      </div>
    </article>
  );
}
