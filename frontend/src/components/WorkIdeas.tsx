import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getManagementMembers } from '../lib/management'
import type { ManagedMember } from '../lib/management'
import { getWorkIdeas, submitWorkIdea } from '../lib/houseUpdates'
import type { WorkIdea } from '../lib/houseUpdates'
import { ContentCard, ContentMessage } from './ContentPage'

export default function WorkIdeas({ admin }: { admin: boolean }) {
  const { session } = useAuth()
  const [ideas, setIdeas] = useState<WorkIdea[]>([])
  const [members, setMembers] = useState<ManagedMember[]>([])
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let active = true
    void Promise.all([getWorkIdeas(), admin ? getManagementMembers() : Promise.resolve([])])
      .then(([items, directory]) => { if (active) { setIdeas(items); setMembers(directory) } })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : 'Chargement impossible.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [admin])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!body.trim()) { setError('Indiquez votre idée.'); return }
    setBusy(true); setError(null); setSuccess(false)
    try {
      const saved = await submitWorkIdea(body)
      setIdeas(items => [saved, ...items]); setBody(''); setSuccess(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Envoi impossible.') }
    finally { setBusy(false) }
  }

  return <section className="mt-8">
    <h2 className="mb-3 text-2xl font-semibold">Proposer une idée de travaux</h2>
    <p className="mb-4 text-slate-600">Les idées sont visibles par leur auteur et les administrateurs généraux, qui peuvent choisir quoi ajouter à la liste publique. Aucun e-mail n’est envoyé.</p>
    {error && <ContentMessage role="alert">{error}</ContentMessage>}
    {success && <p role="status" className="text-green-900">Votre idée a été enregistrée.</p>}
    <ContentCard><form onSubmit={event => void submit(event)} className="space-y-4">
      <label className="block">Votre idée<textarea required maxLength={5000} rows={4} value={body} onChange={event => setBody(event.target.value)} className="mt-1 block w-full border border-stone-300 bg-white p-2" /></label>
      <button className="house-button" disabled={busy || loading}>{busy ? 'Envoi…' : 'Proposer cette idée'}</button>
    </form></ContentCard>
    <h3 className="mt-6 mb-4 text-xl font-semibold">{admin ? 'Idées reçues' : 'Vos idées'}</h3>
    {loading && <ContentMessage>Chargement des idées…</ContentMessage>}
    {!loading && !error && ideas.length === 0 && <p>Aucune idée enregistrée pour le moment.</p>}
    <ul className="space-y-4">{ideas.map(idea => {
      const member = members.find(item => item.user_id === idea.author_id)
      const name = member ? `${member.first_name} ${member.last_name}`.trim() : ''
      const author = idea.author_id === session?.user.id ? 'Vous' : name || member?.email || `Compte ${idea.author_id}`
      return <li key={idea.id}><ContentCard>
        <p className="text-sm text-slate-500">{author} · {new Date(idea.created_at).toLocaleDateString('fr-BE', { timeZone: 'Europe/Brussels' })}</p>
        <p className="mt-3 whitespace-pre-wrap leading-relaxed">{idea.body}</p>
      </ContentCard></li>
    })}</ul>
  </section>
}
