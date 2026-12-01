import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { getMyProfile, isProfileComplete } from '../lib/profiles'
import { canManageBookings } from '../lib/management'
import { getMyMemberAccessStatus } from '../lib/memberAccess'
import type { MemberAccessStatus } from '../lib/memberAccess'

const statusClass = 'rounded-2xl border border-[#5b5d43]/15 bg-white/80 p-6'
const alertClass = 'rounded-2xl border border-red-300 bg-red-50 p-6 text-red-700'

export const PROFILE_PATH = '/profil'

export default function RequireAuth() {
  const { session, loading, error } = useAuth()
  const userId = session?.user.id
  const [access, setAccess] = useState<{ userId: string; status: MemberAccessStatus } | { userId: string; error: string } | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    getMyMemberAccessStatus()
      .then(status => { if (active) setAccess({ userId, status }) })
      .catch((err: unknown) => {
        if (active) setAccess({ userId, error: err instanceof Error ? err.message : 'Impossible de vérifier votre compte.' })
      })
    return () => { active = false }
  }, [userId])

  if (loading) return <p role="status" className={statusClass}>Chargement de votre session...</p>
  if (error) return <p role="alert" className={alertClass}>{error}</p>
  if (!session) return <Navigate to="/connexion" replace />
  if (!access || access.userId !== userId) return <p role="status" className={statusClass}>Vérification de l’approbation de votre compte...</p>
  if ('error' in access) return <p role="alert" className={alertClass}>{access.error}</p>
  if (access.status === 'pending') {
    return <div role="status" className={statusClass}>
      <p>Votre compte est en attente de validation par le propriétaire. Vous pourrez accéder aux espaces membres après approbation.</p>
      <button type="button" className="mt-3 underline" onClick={() => window.location.reload()}>Actualiser la page</button>
    </div>
  }
  return <Outlet />
}

/**
 * Place inside <RequireAuth />. Redirects to /profil until the member profile is complete.
 * With allowOwner, booking managers may pass with an incomplete profile (bootstrap admin on /gestion).
 * Owner pages must still enforce rights server-side; this only skips the profile redirect.
 */
export function ProfileRequired({ allowOwner = false }: { allowOwner?: boolean }) {
  const { session } = useAuth()
  const location = useLocation()
  const userId = session?.user.id
  const onProfilePage = location.pathname === PROFILE_PATH
  const [state, setState] = useState<{ userId: string; complete: boolean } | { userId: string; error: string } | null>(null)

  useEffect(() => {
    if (!userId || onProfilePage) return
    let active = true
    getMyProfile(userId)
      .then(async profile => {
        const complete = isProfileComplete(profile) || (allowOwner && await canManageBookings())
        if (active) setState({ userId, complete })
      })
      .catch((err: unknown) => {
        if (active) setState({ userId, error: err instanceof Error ? err.message : 'Impossible de v\u00e9rifier votre profil.' })
      })
    return () => { active = false }
  }, [userId, onProfilePage, allowOwner, location.pathname])

  if (onProfilePage) return <Outlet />
  if (!userId) return <Navigate to="/connexion" replace />
  if (!state || state.userId !== userId) return <p role="status" className={statusClass}>V&eacute;rification de votre profil...</p>
  if ('error' in state) return <p role="alert" className={alertClass}>{state.error}</p>
  if (!state.complete) return <Navigate to={PROFILE_PATH} replace state={{ from: location.pathname }} />
  return <Outlet />
}
