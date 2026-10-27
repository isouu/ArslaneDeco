import { Paintbrush } from "lucide-react"

const Logo = ({ inverse = false }) => {
  const serif = { fontFamily: "'Bodoni Moda', Georgia, serif" }

  return (
    <a
      href="/"
      aria-label="Arslane Décor, accueil"
      className="group flex items-center gap-3"
    >
      {/* Icon badge */}
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${
          inverse
            ? "border-white/25 bg-white/5 group-hover:bg-white/10"
            : "border-(--gold-primary)/40 bg-(--gold-primary)/10 group-hover:bg-(--gold-primary)/20"
        }`}
      >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-800  ring-(--gold-primary)/50">
        <Paintbrush size={27} strokeWidth={2} color="var(--gold-primary)" />
      </span>
      </span>

      <span className="flex flex-col">
        <span
          className={`block text-2xl font-semibold leading-none tracking-tight ${
            inverse ? "text-white" : "text-gray-900"
          }`}
          style={serif}
        >
          Arslane
          <span
            className={`ml-1 font-normal italic ${
              inverse ? "text-gray-300" : "text-(--moss)"
            }`}
            style={serif}
          >
            Décor
          </span>
        </span>

        {/* Tagline with divider */}
        <span className="mt-1.5 flex items-center gap-2">
          <span className="h-px w-4 bg-(--gold-primary)" />
          <span
            className={`block text-[9px] font-medium uppercase tracking-[0.28em] ${
              inverse ? "text-gray-300" : "text-gray-600"
            }`}
          >
            Peinture &amp; Art Mural
          </span>
        </span>
      </span>
    </a>
  )
}

export default Logo