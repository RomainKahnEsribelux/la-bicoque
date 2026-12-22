import { useEffect, useState } from 'react'
import { ContentCard, ContentMessage, ContentPage } from '../components/ContentPage'
import { getFamilyDocuments, getFamilyDocumentUrl, isDownloadOnlyDocument, isImageDocument } from '../lib/familyContent'
import type { FamilyDocument } from '../lib/familyContent'

export default function Documents() {
  return (
    <ContentPage title="Documents" intro="Documents d’archives accessibles aux membres dont l’adresse e-mail est confirmée.">
      <FamilyDocumentsList />
    </ContentPage>
  )
}

export function FamilyDocumentsList({ assemblyOnly = false, articleId }: { assemblyOnly?: boolean; articleId?: string }) {
  const [documents, setDocuments] = useState<FamilyDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const Heading = assemblyOnly ? 'h3' : 'h2'

  useEffect(() => {
    let active = true
    void getFamilyDocuments(articleId ? { articleId } : assemblyOnly ? 'assembly' : 'general')
      .then(items => { if (active) setDocuments(assemblyOnly || articleId ? items.filter(item => !isImageDocument(item)) : items) })
      .catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les documents.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [assemblyOnly, articleId])

  async function openDocument(document: FamilyDocument) {
    if (isImageDocument(document) && previews[document.id]) {
      setPreviews(current => {
        const next = { ...current }
        delete next[document.id]
        return next
      })
      return
    }
    setOpeningId(document.id)
    setError(null)
    try {
      if (isImageDocument(document)) {
        const url = await getFamilyDocumentUrl(document.storage_path, 300)
        setPreviews(current => ({ ...current, [document.id]: url }))
        return
      }
      if (isDownloadOnlyDocument(document)) {
        window.location.assign(await getFamilyDocumentUrl(document.storage_path, 60, true))
        return
      }
      const url = await getFamilyDocumentUrl(document.storage_path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : 'Impossible de créer un lien temporaire pour ce document.')
    } finally {
      setOpeningId(null)
    }
  }

  if (articleId && !loading && !error && documents.length === 0) return null

  const contents = (
    <>
      {loading && <ContentMessage>Chargement des documents…</ContentMessage>}
      {error && <ContentMessage role="alert">{error} Un compte avec une adresse e-mail confirmée est nécessaire pour consulter les archives.</ContentMessage>}
      {!loading && !error && documents.length === 0 && (
        <ContentCard>
          <Heading className="mb-2 text-xl font-semibold">Aucun document disponible</Heading>
          <p className="text-slate-600">Les documents sont en attente d’import. Aucun document ni contenu historique fictif n’est affiché.</p>
        </ContentCard>
      )}
      {!error && documents.length > 0 && (
        <ul className="space-y-3">
          {documents.map(document => (
            <li key={document.id}>
              <ContentCard>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <Heading className="text-xl font-semibold">{document.title}</Heading>
                    {document.year !== null && <p className="mt-1 text-sm text-slate-500">{document.year}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={openingId !== null}
                    onClick={() => void openDocument(document)}
                    className="rounded-full bg-[#34462f] px-5 py-2.5 font-medium text-white transition hover:bg-[#2b3928] disabled:opacity-60"
                  >
                    {openingId === document.id
                      ? 'Préparation…'
                      : isImageDocument(document)
                        ? previews[document.id] ? 'Masquer l’image' : 'Afficher l’image'
                        : isDownloadOnlyDocument(document) ? 'Télécharger le document' : 'Ouvrir le document'}
                  </button>
                </div>
                {previews[document.id] && (
                  <img
                    src={previews[document.id]}
                    alt={document.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="mt-5 max-h-[70vh] w-full rounded-xl bg-slate-100 object-contain"
                    onError={() => setError('L’image n’a pas pu être affichée. Le lien temporaire a peut-être expiré.')}
                  />
                )}
              </ContentCard>
            </li>
          ))}
        </ul>
      )}
    </>
  )

  return articleId ? (
    <section className="mt-8 border-t border-slate-200 pt-6">
      <h2 className="mb-4 text-xl font-semibold">Document à consulter</h2>
      {contents}
    </section>
  ) : contents
}
