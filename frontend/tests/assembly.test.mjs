import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assemblyCountdown } from '../src/lib/assembly.ts'

test('assembly countdown shows calendar months and remaining time to Brussels midnight', () => {
  assert.deepEqual(assemblyCountdown(new Date('2026-12-24T23:00:00Z')), { months: 9, days: 0, hours: 0 })
  assert.deepEqual(assemblyCountdown(new Date('2026-12-25T23:00:00Z')), { months: 8, days: 30, hours: 0 })
  assert.deepEqual(assemblyCountdown(new Date('2027-03-24T23:00:00Z')), { months: 6, days: 0, hours: 0 })
  assert.deepEqual(assemblyCountdown(new Date('2027-09-23T21:59:00Z')), { months: 0, days: 1, hours: 1 })
  assert.deepEqual(assemblyCountdown(new Date('2027-09-23T22:00:00Z')), { months: 0, days: 1, hours: 0 })
  assert.deepEqual(assemblyCountdown(new Date('2027-09-24T21:59:59Z')), { months: 0, days: 0, hours: 1 })
  assert.equal(assemblyCountdown(new Date('2027-09-24T22:00:00Z')), 'C’est le jour de l’AG')
  assert.equal(assemblyCountdown(new Date('2027-09-25T21:59:00Z')), 'C’est le jour de l’AG')
  assert.equal(assemblyCountdown(new Date('2027-09-25T22:00:00Z')), 'Date de l’AG passée')
})
