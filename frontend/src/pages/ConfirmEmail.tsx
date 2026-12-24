import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { confirmSignupEmail } from '../lib/authFlow'

const cardClass = 'mx-auto max-w-md rounded-2xl border border-[#5b5d43]/15 bg-white/85 p-6 shadow-[0_18px_50px_rgba(49,54,37,0.08)] sm:p-8'

export default function ConfirmEmail() {
  const [tokenHash] = useState(() => new URLSearchParams(window.location.search).get('token_hash'))
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [])

  async function confirm(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !tokenHash || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await confirmSignupEmail(supabase, tokenHash)
      setConfirmed(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La confirmation de cette adresse a échoué.')
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmed) return <Navigate to="/profil" replace />

  return (
    <section className={cardClass}>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">La bicoque</p>
      <h1 className="mb-4 text-3xl font-semibold">Confirmer votre adresse e-mail</h1>
      {tokenHash
        ? <p className="mb-6 leading-relaxed text-slate-600">Pour terminer l’inscription, confirmez votre adresse avec le bouton ci-dessous.</p>
        : <p role="alert" className="mb-6 text-red-700">Ce lien ne contient pas de code de confirmation. Demandez un nouveau lien.</p>}
      {error && <p role="alert" className="mb-6 text-red-700">{error}</p>}
      {tokenHash && <form onSubmit={confirm}>
        <button type="submit" disabled={submitting || !supabase} className="w-full rounded-xl bg-indigo-700 p-3 font-medium text-white shadow-sm hover:bg-indigo-800 disabled:opacity-60">
          {submitting ? 'Confirmation en cours...' : 'Confirmer mon adresse'}
        </button>
      </form>}
      <p className="mt-6 text-sm text-slate-600">
        <Link to="/connexion" className="text-indigo-700 underline">Retour à la connexion</Link>
      </p>
    </section>
  )
}
