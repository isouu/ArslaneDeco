
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--moss)] focus-visible:ring-offset-2';

function GridIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function MasonryIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="11" rx="1.5" />
      <rect x="14" y="3" width="7" height="6" rx="1.5" />
      <rect x="3" y="17" width="7" height="4" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
    </svg>
  );
}

const VIEWS = [
  { id: 'grid', Icon: GridIcon, label: 'Grid view' },
  { id: 'masonry', Icon: MasonryIcon, label: 'Masonry view' },
];

const CATEGORY_LABELS = {
  all: 'All Projects',
  interieur: 'Interior',
  interior: 'Interior',
  exterieur: 'Exterior',
  exterior: 'Exterior',
  sols: 'Flooring',
  flooring: 'Flooring',
  'interieur-plus': 'Interior Plus',
};

const DEFAULT_CATEGORIES = [
  'all',
  'interieur',
  'exterieur',
  'sols',
];

export default function ProjectToolbar({
  categories = DEFAULT_CATEGORIES,
  active,
  onFilterChange,
  view,
  onViewChange,
}) {
  // Ensure Exterior remains available even if it is missing
  // from the categories passed by the parent component.
  const visibleCategories = [
    ...new Set([
      ...categories,
      'all',
      'interieur',
      'exterieur',
      'sols',
    ]),
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      {/* Project category filters */}
      <div
        role="group"
        aria-label="Filter projects"
        className="flex flex-wrap gap-2"
      >
        {visibleCategories.map((category) => {
          const isActive = active === category;

          return (
            <button
              key={category}
              type="button"
              aria-pressed={isActive}
              onClick={() => onFilterChange(category)}
              className={`rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${FOCUS} ${
                isActive
                  ? 'border-[color:var(--moss)] bg-[var(--moss)] text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-[color:var(--moss)]'
              }`}
            >
              {CATEGORY_LABELS[category] ?? category}
            </button>
          );
        })}
      </div>

      {/* Grid / masonry layout switch */}
      <div
        role="group"
        aria-label="Choose project layout"
        className="flex gap-1 rounded-full bg-[var(--bg)] p-1"
      >
        {VIEWS.map(({ id, Icon, label }) => {
          const isActive = view === id;

          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={isActive}
              onClick={() => onViewChange(id)}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${FOCUS} ${
                isActive
                  ? 'bg-[var(--moss)] text-white'
                  : 'text-gray-600 hover:bg-white'
              }`}
            >
              <Icon />
            </button>
          );
        })}
      </div>
    </div>
  );
}
