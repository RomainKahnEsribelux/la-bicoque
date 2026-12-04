import { useEffect, useState } from 'react'
import { ContentCard, ContentMessage } from './ContentPage'
import { getFamilyDocuments, getFamilyDocumentUrl, isImageDocument } from '../lib/familyContent'
import type { FamilyDocument } from '../lib/familyContent'

type ArchivePhotosProps =
  | { section: 'works' | 'assembly'; articleId?: never; title: string }
  | { section?: never; articleId: string; title: string }

export default function ArchivePhotos({ section, articleId, title }: ArchivePhotosProps) {
  const [photos, setPhotos] = useState<{ document: FamilyDocument; url: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    void getFamilyDocuments(articleId !== undefined ? { articleId } : section)
      .then(items => Promise.all(items.filter(isImageDocument).map(async document => ({
        document, url: await getFamilyDocumentUrl(document.storage_path, 3600),
      }))))
      .then(items => { if (active) setPhotos(items) })
      .catch(() => { if (active) setError('Impossible de charger les photos. Réessayez plus tard.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [section, articleId])

  if (articleId && !loading && !error && photos.length === 0) return null

  return <section className="mt-8">
    <h2 className="mb-4 text-2xl font-semibold">{title}</h2>
    {loading && <ContentMessage>Chargement des photos…</ContentMessage>}
    {error && <ContentMessage role="alert">{error}</ContentMessage>}
    {!loading && !error && photos.length === 0 && <ContentCard>Aucune photo disponible pour le moment.</ContentCard>}
    <div className="grid gap-4 sm:grid-cols-2">{photos.map(({ document, url }) => <ContentCard key={document.id}>
      <figure>
        <img src={url} alt={document.title} loading="lazy" referrerPolicy="no-referrer"
          className="max-h-96 w-full rounded-xl bg-slate-100 object-contain"
          onError={() => setError('Une photo n’a pas pu être affichée. Rechargez la page pour réessayer.')} />
        <figcaption className="mt-3 text-sm text-slate-600">{document.title}{document.year ? ` · ${document.year}` : ''}</figcaption>
      </figure>
    </ContentCard>)}</div>
  </section>
}
