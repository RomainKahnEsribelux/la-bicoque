import { lazy, Suspense, useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { ContentCard, ContentMessage, ContentPage } from '../components/ContentPage'
import { getFamilyArticles } from '../lib/familyContent'
import type { FamilyArticle } from '../lib/familyContent'
import { useAuth } from '../auth/AuthContext'

const localStoryModules = import.meta.env.DEV
  ? import.meta.glob<{ default: ComponentType }>('./StoriesPreview.local.tsx')
  : {}
const loadLocalStories = localStoryModules['./StoriesPreview.local.tsx']
const LocalStories = loadLocalStories ? lazy(loadLocalStories) : null

export default function Stories() {
  const { session, loading: authLoading } = useAuth()
  const [articles, setArticles] = useState<FamilyArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadedFor, setLoadedFor] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    if (authLoading) return
    let active = true
    const userId = session?.user.id ?? null
    void Promise.resolve().then(() => {
      if (active) { setLoading(true); setError(null); setArticles([]) }
      return getFamilyArticles()
    })
      .then(items => { if (active) { setArticles(items); setLoadedFor(userId) } })
      .catch(loadError => {
        if (active) { setLoadedFor(userId); setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les histoires.') }
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [authLoading, session?.user.id])
  const ready = !authLoading && loadedFor === (session?.user.id ?? null)

  return (
    <ContentPage title="Histoires" intro="Récits familiaux et repères partagés autour de la maison.">
      {!session && <p className="mb-5 text-slate-600"><Link to="/connexion" className="underline">Connectez-vous</Link> pour découvrir les récits réservés aux membres.</p>}
      {LocalStories && <Suspense fallback={<ContentMessage>Chargement de l’aperçu local…</ContentMessage>}><LocalStories /></Suspense>}
      {(loading || !ready) && <ContentMessage>Chargement des histoires…</ContentMessage>}
      {ready && error && <ContentMessage role="alert">{error}</ContentMessage>}
      {ready && !loading && !error && articles.length === 0 && !LocalStories && (
        <ContentCard>
          <h2 className="mb-2 text-xl font-semibold">Aucun récit publié</h2>
          <p className="text-slate-600">Aucun récit n’a encore été publié.</p>
        </ContentCard>
      )}
      {ready && !error && articles.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {articles.map(article => (
            <li key={article.id}>
              <ContentCard>
                {article.category && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">{article.category}</p>}
                {!article.is_public && <p className="mb-2 text-sm text-slate-600">Réservé aux membres</p>}
                <h2 className="mb-3 text-2xl font-semibold">
                  <Link className="hover:underline" to={`/histoires/${encodeURIComponent(article.slug)}`}>{article.title}</Link>
                </h2>
                <p className="line-clamp-4 whitespace-pre-line leading-relaxed text-slate-600">{article.body}</p>
                <Link className="mt-4 inline-flex font-medium text-indigo-800 underline underline-offset-4" to={`/histoires/${encodeURIComponent(article.slug)}`}>
                  Lire le récit
                </Link>
              </ContentCard>
            </li>
          ))}
        </ul>
      )}
    </ContentPage>
  )
}
