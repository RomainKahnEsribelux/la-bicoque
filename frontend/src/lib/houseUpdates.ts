import { supabase } from './supabase'

export type HouseWork = { id: string; title: string; body: string; updated_at: string }
export type AssemblyProposal = { id: string; author_id: string; title: string; body: string; created_at: string }
export type SmallWork = { id: string; title: string; body: string; is_example: boolean }
export type WorkIdea = {
  id: string
  author_id: string
  title: string
  body: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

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

export async function getSmallWorks(): Promise<SmallWork[]> {
  const { data, error } = await client().from('small_works')
    .select('id,title,body,is_example').order('created_at').order('id').returns<SmallWork[]>()
  if (error) throw new Error('Impossible de charger les petits travaux. Réessayez plus tard.')
  return data
}

export async function saveSmallWork(id: string | null, title: string, body: string): Promise<SmallWork> {
  const values = { title: title.trim(), body: body.trim() }
  const result = id
    ? await client().from('small_works').update(values).eq('id', id).select('id,title,body,is_example').single()
    : await client().from('small_works').insert(values).select('id,title,body,is_example').single()
  if (result.error) throw new Error('Impossible d’enregistrer ce petit travail. Vérifiez vos droits et réessayez.')
  return result.data
}

export async function deleteSmallWork(id: string): Promise<void> {
  const { data, error } = await client().from('small_works').delete().eq('id', id).select('id').single()
  if (error || !data) throw new Error('Impossible de retirer ce petit travail. Vérifiez vos droits et réessayez.')
}

export async function getWorkIdeas(): Promise<WorkIdea[]> {
  const { data, error } = await client().from('work_ideas')
    .select('id,author_id,title,body,status,created_at').order('created_at', { ascending: false }).returns<WorkIdea[]>()
  if (error) throw new Error('Impossible de charger les idées de travaux. Réessayez plus tard.')
  return data
}

export async function submitWorkIdea(title: string, body: string): Promise<WorkIdea> {
  const { data, error } = await client().from('work_ideas')
    .insert({ title: title.trim(), body: body.trim() }).select('id,author_id,title,body,status,created_at').single()
  if (error) throw new Error('Impossible d’envoyer votre idée. Vérifiez votre connexion et réessayez.')
  return data
}

export async function reviewWorkIdea(id: string, decision: 'approved' | 'rejected', title: string, body: string): Promise<void> {
  const { error } = await client().rpc('review_work_idea', {
    p_idea_id: id, p_decision: decision, p_title: title.trim(), p_body: body.trim(),
  })
  if (error) throw new Error('Impossible de traiter cette proposition. Vérifiez son contenu et rechargez la page.')
}
