import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ContentCard, ContentMessage, ContentPage } from '../components/ContentPage'
import { getCapabilities } from '../lib/management'
import { getHouseWorks, saveHouseWork } from '../lib/houseUpdates'
import type { HouseWork } from '../lib/houseUpdates'
import ArchivePhotos from '../components/ArchivePhotos'
import SmallWorks from '../components/SmallWorks'
import WorkIdeas from '../components/WorkIdeas'

export default function Works() {
  const [works, setWorks] = useState<HouseWork[]>([])
  const [admin, setAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [smallWorksVersion, setSmallWorksVersion] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([getHouseWorks(), getCapabilities()])
      .then(([items, capabilities]) => { if (active) { setWorks(items); setAdmin(capabilities.general_admin) } })
      .catch(() => { if (active) setError('Impossible de charger les travaux ou de vérifier vos droits. Réessayez plus tard.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || !body.trim()) { setError('Indiquez un titre et une description.'); return }
    setSaving(true); setError(null)
    try {
      const saved = await saveHouseWork(editing, title, body)
      setWorks(items => [saved, ...items.filter(item => item.id !== saved.id)])
      setEditing(null); setTitle(''); setBody('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’enregistrer les travaux.')
    } finally { setSaving(false) }
  }

  return <ContentPage eyebrow="La vie de la maison" title="Travaux en cours" intro="Les nouvelles des travaux et de l’entretien de La Bicoque.">
    {loading && <ContentMessage>Chargement…</ContentMessage>}
    {error && <ContentMessage role="alert">{error}</ContentMessage>}
    {!loading && !error && works.length === 0 && <ContentCard>Aucune information sur les travaux n’a encore été publiée.</ContentCard>}
    <div className="space-y-4">{works.map(work => <ContentCard key={work.id}>
      <h2 className="text-xl font-semibold">{work.title}</h2>
      <p className="mt-3 whitespace-pre-wrap leading-relaxed">{work.body}</p>
      <p className="mt-3 text-sm text-slate-500">Mis à jour le {new Date(work.updated_at).toLocaleDateString('fr-BE', { timeZone: 'Europe/Brussels' })}</p>
      {admin && <button className="mt-3 underline" type="button" onClick={() => { setEditing(work.id); setTitle(work.title); setBody(work.body); setError(null) }}>Modifier</button>}
    </ContentCard>)}</div>
    <ArchivePhotos section="works" title="Photos des travaux" />
    <SmallWorks admin={admin} refreshKey={smallWorksVersion} />
    <WorkIdeas admin={admin} onPublished={() => setSmallWorksVersion(version => version + 1)} />
    {admin && editing && <section className="mt-8"><ContentCard>
      <h2 className="mb-4 text-xl font-semibold">Modifier les informations</h2>
      <form onSubmit={event => void save(event)} className="space-y-4">
        <label className="block">Titre<input className="mt-1 block w-full border border-stone-300 bg-white p-2" value={title} onChange={event => setTitle(event.target.value)} maxLength={200} required /></label>
        <label className="block">Avancement<textarea className="mt-1 block w-full border border-stone-300 bg-white p-2" value={body} onChange={event => setBody(event.target.value)} maxLength={5000} rows={5} required /></label>
        <button className="house-button" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button type="button" className="ml-4 underline" onClick={() => { setEditing(null); setTitle(''); setBody(''); setError(null) }}>Annuler</button>
      </form>
    </ContentCard></section>}
  </ContentPage>
}
