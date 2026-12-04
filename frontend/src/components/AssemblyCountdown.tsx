import { useEffect, useState } from 'react'
import { assemblyCountdown } from '../lib/assembly'

export default function AssemblyCountdown() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1_000)
    return () => window.clearInterval(timer)
  }, [])
  const countdown = assemblyCountdown(now)

  return <section className="mb-10">
    <p className="house-eyebrow">À noter dans vos agendas</p>
    <h2 className="mt-2 text-2xl font-semibold">Assemblée générale 2027</h2>
    <p className="mt-2 text-slate-600">Samedi 25 septembre 2027</p>
    {typeof countdown === 'string'
      ? <p className="assembly-count">{countdown}</p>
      : <dl className="assembly-countdown" aria-label="Temps restant avant le samedi 25 septembre">
          {([
            ['Mois', countdown.months],
            ['Jours', countdown.days],
            ['Heures', countdown.hours],
          ] as const).map(([label, value]) => <div key={label}>
            <dt>{label}</dt><dd>{String(value).padStart(2, '0')}</dd>
          </div>)}
        </dl>}
    <p className="assembly-caption">Décompte jusqu’au début du samedi 25 septembre à Bruxelles ; l’horaire de l’AG reste à confirmer.</p>
  </section>
}
