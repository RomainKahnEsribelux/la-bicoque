import { supabase } from './supabase'

export type HouseWork = { id: string; title: string; body: string; updated_at: string }
export type AssemblyProposal = { id: string; author_id: string; title: string; body: string; created_at: string }

function client() {
  if (!supabase) throw new Error('Le service est indisponible. Réessayez plus tard.')
  return supabase
}

export async function getHouseWorks(): Promise<HouseWork[]> {
  const { data, error } = await client().from('house_works')
    .select('id,title,body,updated_at').order('updated_at', { ascending: false }).returns<HouseWork[]>()
  if (error) throw new Error('Impossible de charger les travaux. Vérifiez la connexion et la mise en service de la base.')
  return data
}

export async function saveHouseWork(id: string | null, title: string, body: string): Promise<HouseWork> {
  const values = { title: title.trim(), body: body.trim(), updated_at: new Date().toISOString() }
  const result = id
    ? await client().from('house_works').update(values).eq('id', id).select('id,title,body,updated_at').single()
    : await client().from('house_works').insert(values).select('id,title,body,updated_at').single()
  if (result.error) throw new Error('Impossible d’enregistrer les travaux. Vérifiez vos droits et réessayez.')
  return result.data
}

export async function getAssemblyProposals(): Promise<AssemblyProposal[]> {
  const { data, error } = await client().from('assembly_proposals')
    .select('id,author_id,title,body,created_at').order('created_at', { ascending: false }).returns<AssemblyProposal[]>()
  if (error) throw new Error('Impossible de charger les propositions. Vérifiez la connexion et la mise en service de la base.')
  return data
}

export async function submitAssemblyProposal(title: string, body: string): Promise<AssemblyProposal> {
  const { data, error } = await client().from('assembly_proposals')
    .insert({ title: title.trim(), body: body.trim() }).select('id,author_id,title,body,created_at').single()
  if (error) throw new Error('Impossible d’envoyer la proposition. Vérifiez votre connexion et réessayez.')
  return data
}
