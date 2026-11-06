import { useState } from 'react'

const FinishCard = ({ name, description, image }) => {
  const [failed, setFailed] = useState(false)

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#C4992C]/30 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F6F0E1]">
        {failed ? (
          <div className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-[#6B5110]">
            Photo bientôt disponible
          </div>
        ) : (
          <img
            src={image}
            alt={`Exemple de finition ${name}`}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 text-start">
        <h4 className="text-xl font-extrabold tracking-wide text-[#001B48]">{name}</h4>
        <p className="mt-2 text-sm leading-6 text-gray-700">{description}</p>
      </div>
    </article>
  )
}

export default FinishCard