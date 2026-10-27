
export default function SectionHeader({ eyebrow, title, text }) {
  return (
    <header className="mx-auto max-w-3xl text-center">
      {eyebrow && (
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-[#A07A19]">
          {eyebrow}
        </p>
      )}

      <h2 className="text-3xl font-bold tracking-tight text-[#172B3A] sm:text-4xl md:text-5xl">
        {title}
      </h2>

      {text && (
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-gray-600 sm:text-lg">
          {text}
        </p>
      )}
    </header>
  );
}
