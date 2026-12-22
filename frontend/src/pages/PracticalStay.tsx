import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ContentPage } from '../components/ContentPage'
import StayNavigation from '../components/StayNavigation'
import { directionsUrl, getPracticalGuides } from '../lib/memberWorkflows'
import type { PracticalGuide } from '../lib/memberWorkflows'
import { guidePhase } from '../lib/practicalGuides'
import type { GuidePhase } from '../lib/practicalGuides'

const phases: { id: GuidePhase; title: string }[] = [
  { id: 'avant', title: 'Avant le séjour' },
  { id: 'pendant', title: 'Pendant le séjour' },
  { id: 'depart', title: 'Au départ' },
  { id: 'autres', title: 'Autres informations pratiques' },
]

export default function PracticalStay() {
  const [guides, setGuides] = useState<PracticalGuide[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    getPracticalGuides().then(data => { if (active) setGuides(data) })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : 'Chargement impossible.') })
    return () => { active = false }
  }, [])
  return <ContentPage title="Fiche pratique" intro="Les informations pour préparer ton séjour et quitter la maison.">
    <StayNavigation />
    <div className="mb-6 flex flex-wrap gap-5 print:hidden">
      <a className="underline" href={directionsUrl} target="_blank" rel="noreferrer">Itinéraire Google Maps</a>
      <button className="underline" onClick={() => window.print()}>Imprimer la fiche</button>
    </div>
    {error && <p role="alert" className="text-red-800">{error}</p>}
    {!error && guides === null && <p role="status">Chargement...</p>}
    {guides?.length === 0 && <p>Les consignes sont en cours de préparation. Contacte un administrateur pour les informations actuelles.</p>}
    {guides && guides.length > 0 && <>
      <nav aria-label="Rubriques de la fiche pratique" className="mb-6 flex flex-wrap gap-4 print:hidden">
        {phases.filter(phase => phase.id !== 'autres' || guides.some(guide => guidePhase(guide.slug) === phase.id)).map(phase =>
          <a key={phase.id} className="underline" href={`#guide-${phase.id}`}>{phase.title}</a>)}
      </nav>
      <div className="space-y-8">{phases.map(phase => {
        const phaseGuides = guides.filter(guide => guidePhase(guide.slug) === phase.id)
        if (phase.id === 'autres' && !phaseGuides.length) return null
        return <section key={phase.id} id={`guide-${phase.id}`} className="scroll-mt-6">
          <h2 className="mb-4 text-2xl font-semibold">{phase.title}</h2>
          {phase.id === 'avant' && <p className="mb-4">Retrouve les dates et le statut de ta demande dans <Link to="/mes-sejours" className="underline">mes séjours</Link>, et vérifie l’itinéraire avant de partir.</p>}
          {phase.id === 'pendant' && <p className="mb-4">Consulte les informations pratiques ci-dessous et les autres consignes disponibles pour ton séjour.</p>}
          {phase.id === 'depart' && <p className="mb-4">Avant de quitter la maison, consulte les consignes disponibles ci-dessous et dans les autres informations pratiques.</p>}
          <div className="space-y-4">{phaseGuides.map(guide => <article key={guide.slug} className="rounded-2xl bg-white/85 p-6">
            <h3 className="mb-4 text-xl font-semibold">{guide.title}</h3>
            {guide.body.split('\n').filter(Boolean).map((line, index) => <label key={index} className="mb-3 flex items-start gap-3">
              <input type="checkbox" className="mt-1" /><span>{line}</span>
            </label>)}
          </article>)}</div>
        </section>
      })}</div>
    </>}
    <p className="mt-6 text-sm">Synthèse de documents d’octobre 2020. Les détails techniques, contacts, horaires de collecte et tarifs doivent être confirmés par la gestion. Les cases sont une aide locale et ne sont pas enregistrées.</p>
  </ContentPage>
}
