import { supabase } from './supabase'

export type MemberAccessStatus = 'pending' | 'approved'

export async function getMyMemberAccessStatus(): Promise<MemberAccessStatus> {
  if (!supabase) throw new Error('Supabase n’est pas configuré.')
  const { data, error } = await supabase.rpc('get_my_member_access_status')
  if (error) throw new Error('Impossible de vérifier l’état de votre compte. Rechargez la page pour réessayer.')
  if (data !== 'pending' && data !== 'approved') throw new Error('État de compte invalide. Contactez le propriétaire.')
  return data
}
