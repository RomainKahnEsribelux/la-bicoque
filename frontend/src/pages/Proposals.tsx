import { lazy, Suspense, useEffect, useState } from 'react'
import type { ComponentType, FormEvent } from 'react'
import { ContentCard, ContentMessage, ContentPage } from '../components/ContentPage'
import { useAuth } from '../auth/AuthContext'
import { getCapabilities, getManagementMembers } from '../lib/management'
import type { ManagedMember } from '../lib/management'
import { getAssemblyProposals, submitAssemblyProposal } from '../lib/houseUpdates'
import type { AssemblyProposal } from '../lib/houseUpdates'
import { assemblyCountdown } from '../lib/assembly'
import { FamilyDocumentsList } from './Documents'

const localAssemblyModules = import.meta.env.DEV
  ? import.meta.glob<{ default: ComponentType }>('./AssemblyDocumentsPreview.local.tsx')
  : {}
const loadLocalAssemblyDocuments = localAssemblyModules['./AssemblyDocumentsPreview.local.tsx']
const LocalAssemblyDocuments = loadLocalAssemblyDocuments ? lazy(loadLocalAssemblyDocuments) : null

export default function Proposals() {
  const { session } = useAuth()
  const [proposals, setProposals] = useState<AssemblyProposal[]>([])
  const [members, setMembers] = useState<ManagedMember[]>([])
  const [admin, setAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1_000)
    return () => window.clearInterval(timer)
  }, [])
  const countdown = assemblyCountdown(now)

  useEffect(() => {
    let active = true
    async function load() {
      const [items, capabilities] = await Promise.all([getAssemblyProposals(), getCapabilities()])
      const directory = capabilities.general_admin ? await getManagementMembers() : []
      if (active) { setProposals(items); setAdmin(capabilities.general_admin); setMembers(directory) }
    }
    void load().catch(() => { if (active) setError('Impossible de charger les propositions ou de vérifier vos droits. Réessayez plus tard.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || !body.trim()) { setError('Indiquez un titre et votre proposition.'); return }
    setSaving(true); setError(null); setSuccess(false)
    try {
      const saved = await submitAssemblyProposal(title, body)
      setTitle(''); setBody(''); setSuccess(true)
      setProposals(items => [saved, ...items])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’envoyer la proposition.')
    } finally { setSaving(false) }
  }

  return <ContentPage eyebrow="La vie de la maison" title="Assemblée générale">
    <section className="mb-10">
      <p className="house-eyebrow">À noter dans vos agendas</p>
      <h2 className="mt-2 text-2xl font-semibold">Assemblée générale 2027</h2>
      <p className="mt-2 text-slate-600">Week-end des 25 et 26 septembre 2027</p>
      {typeof countdown === 'string'
        ? <p className="assembly-count">{countdown}</p>
        : <dl className="assembly-countdown" aria-label="Temps restant avant le week-end">
            {([
              ['Mois', countdown.months],
              ['Jours', countdown.days],
              ['Heures', countdown.hours],
            ] as const).map(([label, value]) => <div key={label}>
              <dt>{label}</dt><dd>{String(value).padStart(2, '0')}</dd>
            </div>)}
          </dl>}
      <p className="assembly-caption">Décompte jusqu’au début du week-end ; jour et horaire de l’AG à confirmer.</p>
    </section>
    <section>
    <h2 className="mb-2 text-2xl font-semibold">Propositions</h2>
    <p className="mb-4 text-slate-600">Une idée ou un sujet à proposer pour la prochaine assemblée ? Partagez-le ici.</p>
    <p className="mb-6 text-sm text-slate-600">Les propositions sont visibles par leur auteur et les administrateurs généraux, pas par les autres membres. Elles ne sont pas envoyées par e-mail.</p>
    {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
    {success && <p role="status" className="mb-4 text-indigo-800">Votre proposition a été enregistrée.</p>}
    <ContentCard><form onSubmit={event => void submit(event)} className="space-y-4">
      <label className="block">Sujet<input className="mt-1 block w-full border border-stone-300 bg-white p-2" value={title} onChange={event => setTitle(event.target.value)} maxLength={200} required /></label>
      <label className="block">Votre proposition<textarea className="mt-1 block w-full border border-stone-300 bg-white p-2" value={body} onChange={event => setBody(event.target.value)} maxLength={5000} rows={5} required /></label>
      <button className="house-button" disabled={saving || loading}>{saving ? 'Envoi…' : 'Envoyer la proposition'}</button>
    </form></ContentCard>
    <section className="mt-8">
      <h2 className="mb-4 text-2xl font-semibold">{admin ? 'Propositions reçues' : 'Vos propositions'}</h2>
      {loading && <ContentMessage>Chargement…</ContentMessage>}
      {!loading && !error && proposals.length === 0 && <p>Aucune proposition enregistrée pour le moment.</p>}
      <div className="space-y-4">{proposals.map(proposal => {
        const member = members.find(item => item.user_id === proposal.author_id)
        const name = member ? `${member.first_name} ${member.last_name}`.trim() : ''
        const author = proposal.author_id === session?.user.id ? 'Vous' : name || member?.email || `Compte ${proposal.author_id}`
        return <ContentCard key={proposal.id}>
          <h3 className="text-xl font-semibold">{proposal.title}</h3>
          <p className="mt-2 text-sm text-slate-500">{author} · {new Date(proposal.created_at).toLocaleDateString('fr-BE', { timeZone: 'Europe/Brussels' })}</p>
          <p className="mt-3 whitespace-pre-wrap leading-relaxed">{proposal.body}</p>
        </ContentCard>
      })}</div>
    </section>
    </section>
    <section className="mt-10">
      <h2 className="mb-3 text-2xl font-semibold">Années précédentes</h2>
      {LocalAssemblyDocuments
        ? <Suspense fallback={<ContentMessage>Chargement de l’aperçu local…</ContentMessage>}><LocalAssemblyDocuments /></Suspense>
        : <FamilyDocumentsList assemblyOnly />}
    </section>
  </ContentPage>
}
