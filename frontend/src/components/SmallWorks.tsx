import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { deleteSmallWork, getSmallWorks, saveSmallWork } from '../lib/houseUpdates'
import type { SmallWork } from '../lib/houseUpdates'

export default function SmallWorks({ home = false, admin = false, refreshKey = 0 }: { home?: boolean; admin?: boolean; refreshKey?: number }) {
  const [items, setItems] = useState<SmallWork[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  useEffect(() => {
    let active = true
    void getSmallWorks().then(data => { if (active) setItems(data) })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : 'Chargement impossible.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refreshKey])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || !body.trim()) { setError('Indiquez un titre et une description.'); return }
    setBusy(true); setError(null)
    try {
      const saved = await saveSmallWork(editing, title, body)
      setItems(current => editing ? current.map(item => item.id === saved.id ? saved : item) : [...current, saved])
      setEditing(null); setTitle(''); setBody('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Enregistrement impossible.') }
    finally { setBusy(false) }
  }

  async function remove(id: string) {
    if (!window.confirm('Retirer ce petit travail de la liste ?')) return
    setBusy(true); setError(null)
    try {
      await deleteSmallWork(id)
      setItems(current => current.filter(item => item.id !== id))
      if (editing === id) { setEditing(null); setTitle(''); setBody('') }
    } catch (e) { setError(e instanceof Error ? e.message : 'Suppression impossible.') }
    finally { setBusy(false) }
  }

  return <section aria-labelledby="small-works-title" className="my-10 border-t border-[#d6d5c7] pt-8">
    <p className="house-eyebrow">Un petit coup de main</p>
    <h2 id="small-works-title" className="mt-2 text-2xl text-[#34462f]">Petits travaux à envisager</h2>
    <p className="mt-2 max-w-3xl leading-relaxed text-slate-700">Chacun peut aider librement, sans attribution sur le site. Les exemples sont fictifs et ne sont pas des besoins confirmés.</p>
    {loading && <p role="status" className="mt-4">Chargement des petits travaux…</p>}
    {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
    {!loading && !error && items.length === 0 && <p className="mt-4">Aucun petit travail dans la liste pour le moment.</p>}
    <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map((item, index) => <li key={item.id} className="flex gap-4">
        <span aria-hidden="true" className="font-serif text-xl text-[#899e70]">{String(index + 1).padStart(2, '0')}</span>
        <div>
          <h3 className="text-lg font-semibold text-[#34462f]">{item.title}{item.is_example && <span className="ml-2 text-sm font-normal text-slate-600">Exemple</span>}</h3>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{item.body}</p>
          {admin && <div className="mt-2 flex gap-4 text-sm">
            <button type="button" className="underline" disabled={busy} onClick={() => { setEditing(item.id); setTitle(item.title); setBody(item.body); setError(null) }}>Modifier</button>
            <button type="button" className="underline" disabled={busy} onClick={() => void remove(item.id)}>Retirer</button>
          </div>}
        </div>
      </li>)}
    </ul>
    {home && <Link to="/travaux" className="mt-5 inline-block font-semibold text-[#40563a] underline underline-offset-4">Voir les travaux</Link>}
    {admin && editing && <form onSubmit={event => void save(event)} className="mt-8 space-y-3">
      <h3 className="text-xl font-semibold">Modifier un petit travail</h3>
      <p className="text-sm text-slate-600">Cette liste est visible sur la page d’accueil publique. N’y ajoutez pas d’informations privées.</p>
      <label className="block">Titre<input required maxLength={200} value={title} onChange={event => setTitle(event.target.value)} className="mt-1 block w-full border border-stone-300 bg-white p-2" /></label>
      <label className="block">Description<textarea required maxLength={500} value={body} onChange={event => setBody(event.target.value)} rows={3} className="mt-1 block w-full border border-stone-300 bg-white p-2" /></label>
      <button className="house-button" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      <button type="button" className="ml-4 underline" disabled={busy} onClick={() => { setEditing(null); setTitle(''); setBody(''); setError(null) }}>Annuler</button>
    </form>}
  </section>
}
