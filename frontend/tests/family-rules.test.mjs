import { test } from 'node:test'
import assert from 'node:assert/strict'
import { brusselsToday, sixMonthsFrom, familyYear, dateBefore, remainingCapacity, stayHasConflict, stayStatus, stayProgress, formatStayDate, cancellationAllowed, confirmationEligibility, formatMoney } from '../src/lib/familyRules.ts'
import { guidePhase } from '../src/lib/practicalGuides.ts'

test('calendar month clamping, leap days and family year', () => {
  assert.equal(sixMonthsFrom('2026-08-31'), '2027-02-28')
  assert.equal(sixMonthsFrom('2027-08-31'), '2028-02-29')
  assert.equal(sixMonthsFrom('2026-10-21'), '2027-04-21')
  assert.equal(familyYear('2026-06-30'), 2025)
  assert.equal(familyYear('2026-07-01'), 2026)
  assert.equal(dateBefore('2026-11-20', 21), '2026-10-30')
})

test('stay progress preserves pending, conflict and final states', () => {
  assert.equal(stayProgress({ status: 'pending', conflict: false }).step, 0)
  assert.match(stayProgress({ status: 'approved', conflict: false }).message, /pas encore réservées/)
  assert.match(stayProgress({ status: 'approved', conflict: true }).message, /conflit/)
  assert.equal(stayProgress({ status: 'confirmed', conflict: false }).step, 2)
  assert.equal(stayProgress({ status: 'rejected', conflict: false }).step, null)
  assert.equal(stayProgress({ status: 'cancelled', conflict: false }).step, null)
  assert.match(formatStayDate('2026-01-02'), /2 janvier 2026/)
})

test('practical guides use explicit phase prefixes without misclassifying other guides', () => {
  assert.equal(guidePhase('avant-arrivee'), 'avant')
  assert.equal(guidePhase('pendant'), 'pendant')
  assert.equal(guidePhase('depart-menage'), 'depart')
  assert.equal(guidePhase('literie-archive-2026'), 'autres')
  assert.equal(guidePhase('avanture'), 'autres')
})

test('business dates use Brussels across summer and winter boundaries', () => {
  assert.equal(brusselsToday(new Date('2026-07-01T22:30:00Z')), '2026-07-02')
  assert.equal(brusselsToday(new Date('2026-12-01T23:30:00Z')), '2026-12-02')
})

test('shared capacity counts only overlapping nights and exclusive stays block', () => {
  const occupied = [
    { start_date: '2026-11-01', end_date: '2026-11-04', guest_count: 20, stay_mode: 'open', guest_name: 'A' },
    { start_date: '2026-11-03', end_date: '2026-11-05', guest_count: 10, stay_mode: 'open', guest_name: 'B' },
  ]
  assert.equal(remainingCapacity('2026-11-02', occupied, 'open'), 10)
  assert.equal(remainingCapacity('2026-11-03', occupied, 'open'), 0)
  assert.equal(remainingCapacity('2026-11-04', occupied, 'open'), 20)
  assert.equal(stayHasConflict('2026-11-01', '2026-11-03', occupied, 10, 'open'), false)
  assert.equal(stayHasConflict('2026-11-01', '2026-11-04', occupied, 10, 'open'), true)
  assert.equal(stayHasConflict('2026-11-05', '2026-11-06', occupied, 30, 'exclusive'), false)
  assert.equal(stayHasConflict('2026-11-02', '2026-11-03', occupied, 1, 'exclusive'), true)
})

test('stay labels distinguish requests and conflicts; cancellation stops on arrival day', () => {
  assert.match(stayStatus({ status: 'pending', conflict: false }), /reçue/)
  assert.match(stayStatus({ status: 'approved', conflict: true }), /Conflit/)
  assert.equal(stayStatus({ status: 'confirmed', conflict: true }), 'Confirmée')
  assert.equal(stayStatus({ status: 'rejected', conflict: false }), 'Refusée')
  assert.equal(stayStatus({ status: 'cancelled', conflict: false }), 'Annulée')
  assert.equal(confirmationEligibility({ check_in: '2026-11-20' }), '2026-10-30')
  for (const status of ['pending', 'approved', 'confirmed']) {
    assert.equal(cancellationAllowed({ status, check_in: '2026-11-20' }, '2026-11-19'), true)
    assert.equal(cancellationAllowed({ status, check_in: '2026-11-20' }, '2026-11-20'), false)
  }
  assert.equal(cancellationAllowed({ status: 'cancelled', check_in: '2026-11-20' }, '2026-11-19'), false)
  assert.match(formatMoney(12345), /123,45/)
  assert.throws(() => formatMoney(-1), /Montant invalide/)
  assert.throws(() => formatMoney(1.5), /Montant invalide/)
})
