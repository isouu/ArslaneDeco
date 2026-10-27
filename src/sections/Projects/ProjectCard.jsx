// src/sections/Projects/ProjectCard.jsx
import { useEffect, useRef, useState } from 'react';

const PLACEHOLDER = '/images/placeholder.jpg';
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--moss)] focus-visible:ring-offset-2';

export default function ProjectCard({ project, aspectClass = 'aspect-[4/3]', onOpen }) {
  const { title, type } = project;

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef(null);

  const cover = project.images?.[0];
  const src = failed || !cover ? PLACEHOLDER : cover;

  // Handles images that were already cached before React attached onLoad
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) setLoaded(true);
  }, [src]);

  const handleError = () => {
    if (!failed) {
      setFailed(true);
      setLoaded(false);
    } else {
      setLoaded(true); // placeholder failed too: stop the pulse
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => onOpen(project, e.currentTarget)}
      aria-label={`${title}, ${type}, ${project.city}`}
      className={`group relative block w-full overflow-hidden rounded-2xl bg-gray-200 text-start shadow-md shadow-slate-200/60 transition-shadow duration-300 hover:shadow-xl motion-reduce:transition-none ${FOCUS}`}
    >
      <span className={`relative block w-full ${aspectClass}`}>
        {/* Gray pulsing block until the image has loaded */}
        {!loaded && (
          <span className="absolute inset-0 animate-pulse bg-gray-200 motion-reduce:animate-none" />
        )}

        <img
          ref={imgRef}
          src={src}
          alt={`${title} — ${type}`}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={`absolute inset-0 h-full w-full object-cover transition duration-500 ease-out motion-reduce:transition-none motion-safe:group-hover:scale-105 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Text block: slides up on hover-capable devices, always visible on touch / reduced motion */}
        <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 pt-16 text-start text-white transition-transform duration-300 ease-out motion-reduce:transition-none motion-safe:[@media(hover:hover)]:translate-y-full motion-safe:[@media(hover:hover)]:group-hover:translate-y-0 motion-safe:[@media(hover:hover)]:group-focus-visible:translate-y-0">
          <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
            {type}
          </span>
          <span className="mt-1 block text-lg font-bold leading-snug">{title}</span>
          <span className="mt-1 block text-sm text-white/80">{project.city}</span>
        </span>
      </span>
    </button>
  );
}