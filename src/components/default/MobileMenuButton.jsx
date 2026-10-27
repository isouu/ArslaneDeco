import { MdClose, MdMenu } from 'react-icons/md'

const MobileMenuButton = ({
  isOpen,
  onClick,
  className = 'md:hidden text-2xl',
  controlsId,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={className}
      aria-label={isOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
      aria-expanded={isOpen}
      aria-controls={controlsId}
    >
      {isOpen ? <MdClose /> : <MdMenu />}
    </button>
  )
}

export default MobileMenuButton