import { NavLink } from 'react-router-dom'

const links = [
  { to: '/reservation', label: 'Réserver' },
  { to: '/mes-sejours', label: 'Mes séjours' },
  { to: '/sejour-pratique', label: 'Fiche pratique' },
]

export default function StayNavigation() {
  return (
    <nav aria-label="Parcours séjour" className="mb-8 flex flex-wrap gap-2 print:hidden">
      {links.map(({ to, label }) => (
        <NavLink key={to} to={to} className={({ isActive }) =>
          `border px-4 py-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
            isActive ? 'border-indigo-800 bg-indigo-800 text-white' : 'border-[#cbbda7] bg-[#fbf8f0] text-indigo-800 hover:bg-indigo-50'
          }`
        }>{label}</NavLink>
      ))}
    </nav>
  )
}
