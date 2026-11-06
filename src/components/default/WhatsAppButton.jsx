import { FaWhatsapp } from 'react-icons/fa'

function WhatsAppButton() {
  const message = "Bonjour, je souhaite avoir plus d'informations sur vos services."

  return (
    <a
      href={`https://wa.me/213775833692?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact us on WhatsApp"
      className="whatsapp-button fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#C4992C] text-white shadow-lg transition-transform duration-300 hover:scale-110"
    >
      <span className="whatsapp-ripple"></span>
      <span className="whatsapp-ripple delay"></span>
      <FaWhatsapp className="relative z-10 text-3xl" />
    </a>
  )
}

export default WhatsAppButton