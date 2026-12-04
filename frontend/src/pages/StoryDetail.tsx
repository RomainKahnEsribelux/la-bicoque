import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ContentCard, ContentMessage, ContentPage } from '../components/ContentPage'
import { getFamilyArticle } from '../lib/familyContent'
import type { FamilyArticle } from '../lib/familyContent'
import { useAuth } from '../auth/AuthContext'
import { FamilyDocumentsList } from './Documents'

const bicoqueImages = [
  {
    src: 'https://gar.archi/wp-content/uploads/2024/12/bicoque.jpg',
    alt: 'Photographie d’archives de La Bicoque',
    caption: 'La Bicoque · photographie d’archives',
  },
  {
    src: 'https://gar.archi/wp-content/uploads/2024/12/GAR009_32.jpg',
    alt: 'Plan des aménagements de La Bicoque',
    caption: 'Aménagements de la maison · 1901',
  },
  {
    src: 'https://gar.archi/wp-content/uploads/2024/12/GAR009_32_1-1.jpg',
    alt: 'Façade et plans de La Bicoque',
    caption: 'Façade et plan de la maison · 1903',
  },
  {
    src: 'https://gar.archi/wp-content/uploads/2024/12/GAR009_32_2-1.jpg',
    alt: 'Plans et façades du logis du fermier',
    caption: 'Logis du fermier · plans et façades',
  },
  {
    src: 'https://gar.archi/wp-content/uploads/2024/12/GAR009_32_4.jpg',
    alt: 'Plan du projet de garage de La Bicoque',
    caption: 'Projet de garage · 1926',
  },
]

export default function StoryDetail() {
  const { session, loading: authLoading } = useAuth()
  const { slug = '' } = useParams()
  const [article, setArticle] = useState<FamilyArticle | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadedFor, setLoadedFor] = useState<{ userId: string | null; slug: string } | null>(null)

  useEffect(() => {
    if (authLoading) return
    let active = true
    const userId = session?.user.id ?? null
    void Promise.resolve().then(() => {
      if (active) { setLoading(true); setError(null); setArticle(null) }
      return getFamilyArticle(slug)
    })
      .then(item => { if (active) { setArticle(item); setLoadedFor({ userId, slug }) } })
      .catch(loadError => {
        if (active) { setLoadedFor({ userId, slug }); setError(loadError instanceof Error ? loadError.message : 'Impossible de charger ce récit.') }
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug, authLoading, session?.user.id])
  const ready = !authLoading && loadedFor?.userId === (session?.user.id ?? null) && loadedFor.slug === slug

  return (
    <ContentPage title={ready ? article?.title ?? 'Récit familial' : 'Récit familial'}>
      <div className="mb-5"><Link className="font-medium text-indigo-800 underline underline-offset-4" to="/histoires">← Toutes les histoires</Link></div>
      {(loading || !ready) && <ContentMessage>Chargement du récit…</ContentMessage>}
      {ready && error && <ContentMessage role="alert">{error}</ContentMessage>}
      {ready && !loading && !error && !article && (
        <ContentCard>
          <h2 className="mb-2 text-xl font-semibold">Récit introuvable</h2>
          <p className="text-slate-600">Ce récit n’est pas publié ou n’existe pas encore.</p>
        </ContentCard>
      )}
      {ready && article && !error && (
        <ContentCard>
          {article.category && <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-indigo-700">{article.category}</p>}
          {!article.is_public && <p className="mb-3 text-sm text-slate-600">Réservé aux membres</p>}
          <div className="whitespace-pre-wrap leading-8 text-slate-700">{article.body}</div>
          {!article.is_public && <section className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="mb-4 text-xl font-semibold">Document à consulter</h2>
            <FamilyDocumentsList articleId={article.id} />
          </section>}
          {article.slug === 'la-bicoque-paul-comblen' && (
            <section className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="mb-4 text-xl font-semibold">Plans et photographie d’archives</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {bicoqueImages.map(image => (
                  <figure key={image.src}>
                    <a href={image.src} target="_blank" rel="noreferrer">
                      <img src={image.src} alt={image.alt} loading="lazy" className="max-h-96 w-full rounded-xl bg-stone-100 object-contain" />
                    </a>
                    <figcaption className="mt-2 text-sm text-slate-500">{image.caption}</figcaption>
                  </figure>
                ))}
              </div>
              {article.source_url?.startsWith('https://') && (
                <p className="mt-5 text-sm text-slate-600">
                  Plans et photographie reproduits avec autorisation. Source :{' '}
                  <a className="font-medium text-indigo-800 underline underline-offset-4" href={article.source_url} target="_blank" rel="noreferrer">
                    GAR, Université de Liège — notice « La Bicoque »
                  </a>.
                </p>
              )}
            </section>
          )}
          {article.published_at && (
            <p className="mt-7 border-t border-slate-200 pt-4 text-sm text-slate-500">
              Publié le {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date(article.published_at))}
            </p>
          )}
        </ContentCard>
      )}
    </ContentPage>
  )
}
