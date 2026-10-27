const FinishCard = ({ name, description, image }) => (
<article className="h-full overflow-hidden rounded-2xl border border-[#C4992C]/30 bg-white shadow-sm">    <div className="aspect-[4/3] overflow-hidden">
      <img
        src={image}
        alt={`Exemple de finition ${name}`}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-105"
      />
    </div>
    <div className="p-5 text-start">
      <h2 className="text-2xl font-extrabold tracking-wide text-[#001B48] ">{name}</h2>
      <p className="mt-2 text-sm leading-6 text-gray-700">{description}</p>
    </div>
  </article>
)

export default FinishCard