import { useCallback, useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { getHistory, getMemberManagement, getPendingMemberAccess, workflowAction } from '../lib/memberWorkflows'
import type { Administrator, HistoryEntry, Invitation, PendingMemberAccess } from '../lib/memberWorkflows'
import MemberRoles from './MemberRoles'
import { notifyRoleChange } from '../lib/management'
import type { ManagedMember } from '../lib/management'

const button = 'rounded-xl bg-indigo-700 px-4 py-2 text-white disabled:opacity-50'
const input = 'rounded-xl border border-slate-400 bg-white p-3'
const entities: Record<string, string> = {
  booking_requests: 'Séjours et paiements', occupied_periods: 'Occupations et blocages',
  house_settings: 'Paramètres', family_priorities: 'Priorités', member_profiles: 'Profils',
  member_invitations: 'Invitations', member_access_requests: 'Approbations de comptes', site_owners: 'Administrateurs',
  branch_managers: 'Responsables de branche',
}

export default function MemberManagement({ revision, generalAdmin, onRolesChanged }: { revision: number; generalAdmin: boolean; onRolesChanged: () => Promise<boolean> }) {
  const [administrators, setAdministrators] = useState<Administrator[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [entries, setEntries] = useState<HistoryEntry[]>([])
  const [page, setPage] = useState(0)
  const [entity, setEntity] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [invitationReason, setInvitationReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [members, setMembers] = useState<ManagedMember[]>([])
  const [pendingMembers, setPendingMembers] = useState<PendingMemberAccess[]>([])
  const [reviewingUserId, setReviewingUserId] = useState<string | null>(null)
  const [approvalReason, setApprovalReason] = useState('')
  const reload = useCallback(async () => {
    const [management, history, pending] = await Promise.all([
      getMemberManagement(), getHistory(page, entity),
      generalAdmin ? getPendingMemberAccess() : Promise.resolve([] as PendingMemberAccess[]),
    ])
    setAdministrators(management.administrators)
    setMembers(management.members)
    setInvitations(management.invitations)
    setEntries(history.entries)
    setHasMore(history.hasMore)
    setPendingMembers(pending)
  }, [page, entity, generalAdmin])
  useEffect(() => {
    let active = true
    void Promise.resolve().then(reload).catch(e => { if (active) setError(e instanceof Error ? e.message : 'Chargement impossible.') })
    return () => { active = false }
  }, [reload, revision])
  async function perform(name: string, args: Record<string, string>, message: string): Promise<boolean> {
    if (busy) return false
    setBusy(true); setError(null); setNotice(null)
    try {
      await workflowAction(name, args)
      await reload()
      setNotice(message)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action impossible.')
      return false
    }
    finally { setBusy(false) }
  }
  async function approveAccess(event: SubmitEvent<HTMLFormElement>, member: PendingMemberAccess) {
    event.preventDefault()
    if (await perform('owner_approve_member_access', {
      p_user_id: member.user_id, p_reason: approvalReason.trim(),
    }, 'Accès approuvé. Le compte pourra maintenant compléter son profil.')) {
      setReviewingUserId(null)
      setApprovalReason('')
    }
  }
  async function invite(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (role === 'admin' && !window.confirm('Réserver une place admin général pour cette adresse ? Si son compte existe déjà, les droits sont attribués immédiatement.')) return
    await perform('owner_invite_member', { p_email: email.trim(), p_role: role, p_reason: invitationReason.trim() },
      role === 'admin'
        ? 'Invitation admin enregistrée. Aucun e-mail envoyé. Pour un compte déjà créé, les droits sont appliqués immédiatement.'
        : 'Invitation enregistrée. Aucun e-mail envoyé. La personne devra créer un compte et faire approuver son accès membre.')
  }
  async function copyLink() {
    setError(null); setNotice(null)
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/inscription`)
      setNotice('Lien public d’inscription copié. Il ne contient aucun droit administrateur.')
    } catch { setError('Copie impossible. Copie manuellement le lien affiché ci-dessous.') }
  }
  return <>
    <MemberRoles members={members} generalAdmin={generalAdmin} onChanged={async () => {
      notifyRoleChange()
      if (await onRolesChanged()) await reload()
    }} />
    <section className="space-y-4 rounded-2xl bg-white/85 p-6">
      <h2 className="text-xl font-semibold">Membres et administrateurs</h2>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {notice && <p role="status" className="text-green-900">{notice}</p>}
      <p>Deux administrateurs généraux maximum, invitations admin en attente comprises, et trois places de responsable de branche. Aucun droit ne peut être choisi par un nouvel inscrit.</p>
      <ul>{administrators.map(admin => <li key={admin.user_id}>{admin.email} — administrateur</li>)}</ul>
      {generalAdmin && <section className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
        <h3 className="font-semibold">Comptes en attente de validation</h3>
        <p className="text-sm">Valider un compte ouvre l’accès membre, sans attribuer de rôle administrateur. Les renseignements ci-dessous ont été fournis à l’inscription.</p>
        {pendingMembers.length === 0 && <p>Aucun compte en attente.</p>}
        <ul className="space-y-4">{pendingMembers.map(member => <li key={member.user_id} className="border-t border-amber-200 pt-3">
          <p className="break-all font-medium">{member.first_name} {member.last_name} · {member.email}</p>
          <p className="text-sm">Branche déclarée : {member.branch ?? 'À préciser'} · Demande du {new Date(member.requested_at).toLocaleString('fr-BE')}</p>
          {reviewingUserId === member.user_id ? (
            <form onSubmit={event => void approveAccess(event, member)} className="mt-3 space-y-2">
              <label className="block">Motif de validation<textarea required maxLength={500} value={approvalReason}
                onChange={event => setApprovalReason(event.target.value)} className="mt-1 block w-full rounded border p-3" /></label>
              <button disabled={busy || !approvalReason.trim()} className={button}>Approuver l’accès membre</button>
              <button type="button" disabled={busy} className="ml-3 underline" onClick={() => setReviewingUserId(null)}>Annuler</button>
            </form>
          ) : <button disabled={busy} className="mt-2 text-indigo-800 underline"
            onClick={() => { setReviewingUserId(member.user_id); setApprovalReason('') }}>Valider ce compte</button>}
        </li>)}</ul>
      </section>}
      <form onSubmit={invite} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1">Adresse e-mail
          <input required type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} className={input} />
        </label>
        <label className="grid gap-1">Rôle
          <select value={role} onChange={e => setRole(e.target.value)} className={input}>
            <option value="member">Membre</option>{generalAdmin && <option value="admin">Administrateur général</option>}
          </select>
        </label>
        {generalAdmin && role === 'admin' && <label className="grid gap-1">Motif de nomination
          <input required maxLength={500} value={invitationReason} onChange={e => setInvitationReason(e.target.value)} className={input} />
        </label>}
        <button disabled={busy} className={button}>Enregistrer l’invitation</button>
      </form>
      <p className="rounded bg-amber-50 p-3">Aucun e-mail d’invitation n’est envoyé et cette action ne crée pas de compte. Une invitation admin réserve une place et attribue le rôle à l’adresse invitée ; une invitation membre ne remplace pas l’approbation manuelle de l’accès.</p>
      <p className="break-all">Lien public : {window.location.origin}/inscription</p>
      <button className={button} onClick={() => void copyLink()}>Copier le lien d’inscription</button>
      <p className="text-sm">La personne doit utiliser exactement l’adresse invitée et créer son compte. Pour le parcours validation avant admin, partagez le lien public ; approuvez ensuite le compte dans cette page et attribuez le rôle séparément. Une invitation admin explicite réserve directement le rôle pour cette adresse.</p>
      <ul className="space-y-3">{invitations.map(invitation => <li key={invitation.id} className="border-t pt-3">
        <p>{invitation.email} · {invitation.role === 'admin' ? 'Administrateur' : 'Membre'} · {invitation.cancelled_at ? 'Annulée' : invitation.accepted_at ? 'Compte créé' : 'En attente de création du compte — aucun e-mail envoyé'}</p>
        {!invitation.cancelled_at && !invitation.accepted_at && <button disabled={busy} className="text-red-800 underline"
          onClick={() => {
            if (window.confirm('Annuler cette invitation et libérer sa place administrateur éventuelle ?'))
              void perform('owner_cancel_invitation', { p_id: invitation.id }, 'Invitation annulée.')
          }}>Annuler l’invitation</button>}
      </li>)}</ul>
    </section>
    <section className="space-y-4 rounded-2xl bg-white/85 p-6">
      <h2 className="text-xl font-semibold">Historique des actions</h2>
      <p className="text-sm">Depuis l’installation de ce journal uniquement. Les actions antérieures ne sont pas reconstituées. Les coordonnées bancaires et secrets ne sont pas copiés dans le journal.</p>
      <label className="grid gap-1">Type d’action
        <select value={entity} onChange={e => { setEntity(e.target.value); setPage(0) }} className={input}>
          <option value="">Tous</option>{Object.entries(entities).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <button className="underline" onClick={() => void reload().catch(e => setError(e instanceof Error ? e.message : 'Chargement impossible.'))}>Actualiser l’historique</button>
      {entries.length === 0 && <p>Aucune action dans cette vue.</p>}
      <ul className="space-y-4">{entries.map(entry => <li key={entry.id} className="border-t pt-3">
        <p className="font-medium">{entities[entry.entity] ?? entry.entity} · {entry.operation} · {new Date(entry.created_at).toLocaleString('fr-BE')}</p>
        <p className="break-all text-sm">Acteur : {entry.actor_kind === 'system' ? 'Traitement automatique / serveur' :
          administrators.find(a => a.user_id === entry.actor_id)?.email ?? entry.actor_id} · Référence : {entry.entity_id}</p>
        {entry.reason && <p>Motif : {entry.reason}</p>}
        <pre className="overflow-x-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(entry.details, null, 2)}</pre>
      </li>)}</ul>
      <div className="flex gap-4">
        <button className={button} disabled={page === 0} onClick={() => setPage(p => p - 1)}>Précédent</button>
        <span>Page {page + 1}</span>
        <button className={button} disabled={!hasMore} onClick={() => setPage(p => p + 1)}>Suivant</button>
      </div>
    </section>
  </>
}
