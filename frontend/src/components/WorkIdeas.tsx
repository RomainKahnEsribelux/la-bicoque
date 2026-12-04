import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getManagementMembers } from '../lib/management'
import type { ManagedMember } from '../lib/management'
import { getWorkIdeas, reviewWorkIdea, submitAssemblyProposal, submitWorkIdea } from '../lib/houseUpdates'
import type { WorkIdea } from '../lib/houseUpdates'
import { ContentCard, ContentMessage } from './ContentPage'

const statusLabels: Record<WorkIdea['status'], string> = {
  pending: 'En attente de validation',
  approved: 'Ajoutée aux petits travaux',
  rejected: 'Non retenue',
}

export default function WorkIdeas({ admin, onPublished }: { admin: boolean; onPublished: () => void }) {
  const { session } = useAuth()
  const [ideas, setIdeas] = useState<WorkIdea[]>([])
  const [members, setMembers] = useState<ManagedMember[]>([])
  const [kind, setKind] = useState<'small' | 'assembly'>('small')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [reviewing, setReviewing] = useState<string | null>(null)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewBody, setReviewBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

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
    if (!title.trim() || !body.trim()) { setError('Indiquez un titre et une description.'); return }
    if (kind === 'small' && body.trim().length > 500) { setError('La description d’un petit travail ne peut pas dépasser 500 caractères.'); return }
    setBusy(true); setError(null); setSuccess(null)
    try {
      if (kind === 'small') {
        const saved = await submitWorkIdea(title, body)
        setIdeas(items => [saved, ...items])
        setSuccess('Votre proposition attend la validation d’un administrateur.')
      } else {
        await submitAssemblyProposal(title, body)
        setSuccess('Votre proposition a été envoyée à l’assemblée générale.')
      }
      setTitle(''); setBody('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Envoi impossible.') }
    finally { setBusy(false) }
  }

  async function review(idea: WorkIdea, decision: 'approved' | 'rejected') {
    if (decision === 'approved' && (!reviewTitle.trim() || !reviewBody.trim() || reviewBody.trim().length > 500)) {
      setError('Pour publier, indiquez un titre et une description de 500 caractères maximum.')
      return
    }
    setBusy(true); setError(null); setSuccess(null)
    try {
      await reviewWorkIdea(idea.id, decision, reviewTitle, reviewBody)
      setIdeas(items => items.map(item => item.id === idea.id ? { ...item, status: decision } : item))
      setReviewing(null)
      if (decision === 'approved') onPublished()
      setSuccess(decision === 'approved' ? 'Le petit travail est publié sur l’accueil.' : 'La proposition n’a pas été retenue.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Traitement impossible.') }
    finally { setBusy(false) }
  }

  return <section className="mt-8">
    <h2 className="mb-3 text-2xl font-semibold">Proposer des travaux</h2>
    <p className="mb-4 text-slate-600">Les petits travaux sont publiés sur l’accueil après validation. Les projets plus importants sont transmis à l’assemblée générale.</p>
    {error && <ContentMessage role="alert">{error}</ContentMessage>}
    {success && <p role="status" className="mb-4 text-green-900">{success}</p>}
    <ContentCard><form onSubmit={event => void submit(event)} className="space-y-4">
      <label className="block">Type de proposition
        <select value={kind} onChange={event => setKind(event.target.value === 'assembly' ? 'assembly' : 'small')} className="mt-1 block w-full border border-stone-300 bg-white p-2">
          <option value="small">Petit travail</option>
          <option value="assembly">Projet plus important pour l’AG</option>
        </select>
      </label>
      <p className="text-sm text-slate-600">{kind === 'small'
        ? 'Après validation, le titre et la description seront visibles par tous. N’y mettez pas d’informations privées.'
        : 'Visible uniquement par vous et les administrateurs, comme les autres propositions à l’AG.'}</p>
      <label className="block">Titre<input required maxLength={200} value={title} onChange={event => setTitle(event.target.value)} className="mt-1 block w-full border border-stone-300 bg-white p-2" /></label>
      <label className="block">Description<textarea required maxLength={kind === 'small' ? 500 : 5000} rows={4} value={body} onChange={event => setBody(event.target.value)} className="mt-1 block w-full border border-stone-300 bg-white p-2" /></label>
      <button className="house-button" disabled={busy || loading}>{busy ? 'Envoi…' : 'Envoyer la proposition'}</button>
    </form></ContentCard>
    <p className="mt-4 text-sm text-slate-600">Les propositions pour l’AG se consultent sur la page <Link className="underline" to="/propositions">Assemblée générale</Link>. Aucun e-mail n’est envoyé.</p>
    <h3 className="mt-6 mb-4 text-xl font-semibold">{admin ? 'Propositions de petits travaux' : 'Vos propositions de petits travaux'}</h3>
    {loading && <ContentMessage>Chargement des propositions…</ContentMessage>}
    {!loading && !error && ideas.length === 0 && <p>Aucune proposition pour le moment.</p>}
    <ul className="space-y-4">{ideas.map(idea => {
      const member = members.find(item => item.user_id === idea.author_id)
      const name = member ? `${member.first_name} ${member.last_name}`.trim() : ''
      const author = idea.author_id === session?.user.id ? 'Vous' : name || member?.email || `Compte ${idea.author_id}`
      return <li key={idea.id}><ContentCard>
        <h4 className="text-lg font-semibold">{idea.title}</h4>
        <p className="text-sm text-slate-500">{author} · {new Date(idea.created_at).toLocaleDateString('fr-BE', { timeZone: 'Europe/Brussels' })} · {statusLabels[idea.status]}</p>
        <p className="mt-3 whitespace-pre-wrap leading-relaxed">{idea.body}</p>
        {admin && idea.status === 'pending' && (reviewing === idea.id
          ? <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-600">Vérifiez le contenu avant de le rendre public.</p>
            <label className="block">Titre public<input maxLength={200} value={reviewTitle} onChange={event => setReviewTitle(event.target.value)} className="mt-1 block w-full border border-stone-300 bg-white p-2" /></label>
            <label className="block">Description publique<textarea maxLength={500} rows={3} value={reviewBody} onChange={event => setReviewBody(event.target.value)} className="mt-1 block w-full border border-stone-300 bg-white p-2" /></label>
            <button type="button" className="house-button" disabled={busy} onClick={() => void review(idea, 'approved')}>Valider et publier</button>
            <button type="button" className="ml-4 underline" disabled={busy} onClick={() => void review(idea, 'rejected')}>Ne pas retenir</button>
            <button type="button" className="ml-4 underline" disabled={busy} onClick={() => setReviewing(null)}>Annuler</button>
          </div>
          : <button type="button" className="mt-3 underline" disabled={busy} onClick={() => { setReviewing(idea.id); setReviewTitle(idea.title); setReviewBody(idea.body); setError(null) }}>Examiner</button>)}
      </ContentCard></li>
    })}</ul>
  </section>
}
