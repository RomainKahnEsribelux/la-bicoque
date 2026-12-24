import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import { supabase } from '../lib/supabase'
import FamilyBanner from './FamilyBanner'
import { canManageBookings } from '../lib/management'
import { getMyMemberAccessStatus } from '../lib/memberAccess'

const hasLocalArchivePreview = import.meta.env.DEV
  && Object.keys(import.meta.glob('../pages/ArchivePreview.local.tsx')).length > 0

function NavMenu({ label, open, active, onToggle, alignRight = false, children }: {
  label: string
  open: boolean
  active: boolean
  onToggle: () => void
  alignRight?: boolean
  children: ReactNode
}) {
  return (
    <div className="sm:relative">
      <button type="button" className={`site-nav-link inline-flex min-h-11 items-center gap-1 ${active ? 'font-bold underline decoration-[#a66a4b]' : ''}`} aria-expanded={open} onClick={onToggle}>
        {label} {active && <span className="sr-only">(rubrique active)</span>} <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      {open && (
        <div className={`absolute left-0 right-0 top-full z-50 mt-2 flex flex-col gap-1 border border-[#cbbda7] bg-[#fbf8f0] p-3 shadow-md sm:left-0 sm:right-auto sm:w-56 ${alignRight ? 'sm:!left-auto sm:!right-0' : ''}`}>
          {children}
        </div>
      )}
    </div>
  )
}

const menuItemClass = 'site-nav-link px-3 py-2 text-left hover:bg-[#5b5d43]/10'
const navItemClass = ({ isActive }: { isActive: boolean }) => `${menuItemClass}${isActive ? ' font-bold underline decoration-[#a66a4b]' : ''}`

export default function Layout() {
  const { session, loading, error: authError } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [year] = useState(() => new Date().getFullYear())
  const [ownerId, setOwnerId] = useState<string | null>(null)
  const [approvedUserId, setApprovedUserId] = useState<string | null>(null)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)
  const { pathname, search } = useLocation()
  const archiveSection = pathname === '/apercu-archives' ? new URLSearchParams(search).get('rubrique') : null
  const worksActive = pathname === '/travaux' || archiveSection === 'travaux'
  const assemblyActive = pathname === '/propositions' || archiveSection === 'assemblee'
  const activeSection = pathname === '/' || pathname === '/contact' || pathname.startsWith('/histoires') ? 'maison'
    : ['/reservation', '/activites', '/sejour-pratique'].includes(pathname) ? 'sejour'
      : ['/travaux', '/propositions', '/documents', '/apercu-archives'].includes(pathname) ? 'vie'
        : ['/profil', '/mes-sejours', '/gestion', '/connexion', '/inscription', '/mot-de-passe-oublie', '/nouveau-mot-de-passe', '/auth/callback', '/confirmer-adresse'].includes(pathname) ? 'compte'
          : null

  useEffect(() => {
    if (!openMenu) return
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) setOpenMenu(null)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        navRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus()
        setOpenMenu(null)
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [openMenu])

  useEffect(() => {
    const userId = session?.user.id
    if (!userId) return
    let active = true
    let refresh = () => {}
    void getMyMemberAccessStatus().then(status => {
      if (!active) return
      if (status !== 'approved') {
        setOwnerId(null)
        setApprovedUserId(null)
        return
      }
      setApprovedUserId(userId)
      refresh = () => {
        void canManageBookings().then(owner => { if (active) setOwnerId(owner ? userId : null) })
          .catch(() => { if (active) setError('Impossible de vérifier les droits de gestion. Réessaie en rechargeant la page.') })
      }
      refresh()
      window.addEventListener('management-roles-changed', refresh)
    }).catch(() => {
      if (active) {
        setOwnerId(null)
        setApprovedUserId(null)
        setError('Impossible de vérifier le compte. Réessaie en rechargeant la page.')
      }
    })
    return () => {
      active = false
      window.removeEventListener('management-roles-changed', refresh)
    }
  }, [session?.user.id])

  async function signOut() {
    if (!supabase || signingOut) return
    setSigningOut(true)
    setError(null)
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) setError('D\u00e9connexion impossible. Veuillez r\u00e9essayer.')
    } catch {
      setError('Le service est inaccessible. Veuillez r\u00e9essayer la d\u00e9connexion.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col text-slate-800">
      <header className="site-header">
        <nav ref={navRef} aria-label="Navigation principale" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6" onClick={event => {
          if (event.target instanceof Element && event.target.closest('a')) setOpenMenu(null)
        }}>
          <Link to="/" className="site-brand" aria-label="La Bicoque, accueil">
            <span className="site-brand-name">La Bicoque</span>
            <span className="site-brand-note">Maison des Bicoquins · Stavelot</span>
          </Link>
          <div className="relative flex w-full flex-wrap items-center gap-x-5 gap-y-3 sm:w-auto">
            <NavMenu label="La maison" active={activeSection === 'maison'} open={openMenu === 'maison'} onToggle={() => setOpenMenu(openMenu === 'maison' ? null : 'maison')}>
              <NavLink to="/" end className={navItemClass}>Accueil</NavLink>
              <NavLink to="/histoires" className={navItemClass}>Histoires</NavLink>
              <NavLink to="/contact" className={navItemClass}>Contact</NavLink>
            </NavMenu>
            <NavMenu label="Préparer son séjour" active={activeSection === 'sejour'} open={openMenu === 'sejour'} onToggle={() => setOpenMenu(openMenu === 'sejour' ? null : 'sejour')}>
              <NavLink to="/reservation" className={navItemClass}>Réservation</NavLink>
              <NavLink to="/activites" className={navItemClass}>Activités</NavLink>
              {session && approvedUserId === session.user.id && !loading && !authError && <NavLink to="/sejour-pratique" className={navItemClass}>Fiche pratique</NavLink>}
            </NavMenu>
            <NavMenu label="Vie de la Bicoque" active={activeSection === 'vie'} open={openMenu === 'vie'} onToggle={() => setOpenMenu(openMenu === 'vie' ? null : 'vie')}>
              <Link to={hasLocalArchivePreview ? '/apercu-archives?rubrique=travaux' : '/travaux'} aria-current={worksActive ? 'page' : undefined} className={navItemClass({ isActive: worksActive })}>Travaux en cours</Link>
              <Link to={hasLocalArchivePreview ? '/apercu-archives?rubrique=assemblee' : '/propositions'} aria-current={assemblyActive ? 'page' : undefined} className={navItemClass({ isActive: assemblyActive })}>Assemblée générale</Link>
              {session && approvedUserId === session.user.id && !loading && !authError && <NavLink to="/documents" className={navItemClass}>Documents</NavLink>}
            </NavMenu>
            {!loading && !authError && (
              <NavMenu label="Mon compte" active={activeSection === 'compte'} open={openMenu === 'compte'} onToggle={() => setOpenMenu(openMenu === 'compte' ? null : 'compte')} alignRight>
                {session && approvedUserId === session.user.id
                  ? <>
                      <NavLink to="/profil" className={navItemClass}>Mon profil</NavLink>
                      <NavLink to="/mes-sejours" className={navItemClass}>Mes séjours</NavLink>
                      {ownerId === session.user.id && <NavLink to="/gestion" className={navItemClass}>Gestion</NavLink>}
                    </>
                  : session
                    ? <span className="px-3 py-2 text-sm">Confirmation de l’e-mail requise</span>
                    : <><NavLink to="/connexion" className={navItemClass}>Connexion</NavLink>
                        <NavLink to="/inscription" className={navItemClass}>Créer un compte</NavLink></>}
                {session && <button type="button" onClick={() => { setOpenMenu(null); void signOut() }} disabled={signingOut} className={`${menuItemClass} disabled:opacity-60`}>
                  {signingOut ? 'D\u00e9connexion...' : 'Se d\u00e9connecter'}
                </button>}
              </NavMenu>
            )}
            <NavLink to="/reservation" className="bg-[#34462f] px-4 py-3 font-medium text-white hover:bg-[#465b40] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34462f]">Réserver</NavLink>
          </div>
        </nav>
      </header>
      {pathname === '/' && !loading && !authError && !session && (
        <aside aria-label="Espace membres" className="bg-[#40563a] text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
            <p>Connecte-toi pour accéder aux documents, réservations et infos pratiques.</p>
            <Link to="/connexion" className="inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Se connecter</Link>
          </div>
        </aside>
      )}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
        {authError && <p role="status" className="mb-4 text-red-700">Le service de connexion est indisponible.</p>}
        <FamilyBanner />
        <Outlet />
      </main>
      <footer className="border-t border-[#d5c9b5] bg-[#eee8d9] px-4 py-5 text-center text-sm text-[#665b4c]">
        La bicoque <span aria-hidden="true">·</span> © {year}
        <p className="mt-1">Société des Bicoquins · Stavelot, Belgique</p>
      </footer>
    </div>
  )
}
