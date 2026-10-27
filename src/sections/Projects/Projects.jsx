
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import SectionHeader from '../../components/SectionHeader';
import { getProjects, getStats } from './projectsData';
import ProjectStats from './ProjectStats';
import ProjectFeatured from './ProjectFeatured';
import ProjectCarousel from './ProjectCarousel';
import ProjectToolbar from './ProjectToolbar';
import ProjectGallery from './ProjectGallery';


export default function Projects() {
  // All state for this section
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('masonry');

  const triggerRef = useRef(null);

  // Fetch projects and statistics
  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setError(false);

    getProjects()
      .then((data) => {
        if (ignore) return;

        setProjects(data);
        setLoading(false);
      })
      .catch(() => {
        if (ignore) return;

        setError(true);
        setLoading(false);
      });

    getStats()
      .then((data) => {
        if (!ignore) {
          setStats(data);
        }
      })
      .catch(() => {
        // Statistics are optional.
      });

    return () => {
      ignore = true;
    };
  }, [attempt]);

  // Categories for the filter toolbar
  const categories = useMemo(
    () => ['all', ...new Set(projects.map((project) => project.category))],
    [projects]
  );

  // Projects displayed according to the active filter
  const filtered = useMemo(
    () =>
      filter === 'all'
        ? projects
        : projects.filter((project) => project.category === filter),
    [projects, filter]
  );

  // Featured project
  const featured = useMemo(
    () => projects.find((project) => project.featured),
    [projects]
  );

  // Handlers
  const handleFilterChange = (category) => {
    setFilter(category);
  };

  const handleRetry = () => {
    setAttempt((previous) => previous + 1);
  };

  const openProject = (project, triggerElement) => {
    triggerRef.current = triggerElement ?? null;

    const indexInFiltered = filtered.findIndex(
      (item) => item.id === project.id
    );

    if (indexInFiltered >= 0) {
      setLightboxIndex(indexInFiltered);
      return;
    }

    // If the project is outside the current filter, show all projects.
    setFilter('all');

    const indexInAll = projects.findIndex(
      (item) => item.id === project.id
    );

    setLightboxIndex(indexInAll >= 0 ? indexInAll : null);
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  return (
    <section id="projects" className="bg-white px-6 py-20">
      <div className="mx-auto max-w-6xl space-y-16">
        <SectionHeader
          eyebrow="NOS RÉALISATIONS"
          title="Nos projets"
          text="Découvrez nos derniers projets et la qualité de notre travail."
        />

        <ProjectStats
          stats={
            stats ?? {
              projects: 25,
              years: 5,
              cities: 9,
              clients: 40,
            }
          }
        />

        {/* Featured project and carousel */}
        <ProjectFeatured
          project={featured}
        />

        <ProjectCarousel
          projects={projects}
        />

        {/* Toolbar and complete project gallery */}
        <div className="space-y-8">
          {!loading && !error && (
            <ProjectToolbar
              categories={categories}
              active={filter}
              onFilterChange={handleFilterChange}
              view={view}
              onViewChange={setView}
            />
          )}

          <ProjectGallery
            projects={filtered}
            loading={loading}
            error={error}
            onRetry={handleRetry}
            view={view}
            filter={filter}
            onOpen={openProject}
          />
        </div>
      </div>
    </section>
  );
}
