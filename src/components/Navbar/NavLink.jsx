const NavLink = ({ label, link, onClick, className = '' }) => {
  return (
    <a
      href={link}
      onClick={onClick}
      className={`text-gray-700 px-3 py-2 rounded-lg transition duration-300 hover:bg-gray-50 hover:text-[var(--moss)] ${className}`}
    >
      {label}
    </a>
  )
}

export default NavLink