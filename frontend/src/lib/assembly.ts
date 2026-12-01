import { brusselsToday } from './familyRules.ts'

const target = Date.parse('2027-09-25T00:00:00+02:00')
const brusselsOffset = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Brussels', timeZoneName: 'shortOffset',
})

function monthAnchor(monthsBefore: number) {
  const date = new Date(Date.UTC(2027, 8 - monthsBefore, 25))
  const localMidnightGuess = new Date(date.getTime() - 2 * 3_600_000)
  const offset = brusselsOffset.formatToParts(localMidnightGuess).find(part => part.type === 'timeZoneName')?.value
  const match = offset?.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/)
  if (!match) throw new Error('Impossible de déterminer le fuseau horaire de Bruxelles.')
  const minutes = (Number(match[2]) * 60 + Number(match[3] ?? 0)) * (match[1] === '+' ? 1 : -1)
  return date.getTime() - minutes * 60_000
}

export function assemblyCountdown(now: Date) {
  if (now.getTime() < target) {
    const [year, month] = brusselsToday(now).split('-').map(Number)
    let months = (2027 - year) * 12 + 9 - month
    let anchor = monthAnchor(months)
    if (anchor < now.getTime()) {
      months -= 1
      anchor = monthAnchor(months)
    }
    const hours = Math.ceil((anchor - now.getTime()) / 3_600_000)
    return {
      months,
      days: Math.floor(hours / 24),
      hours: hours % 24,
    }
  }

  const today = brusselsToday(now)
  if (today <= '2027-09-26') return 'Le week-end de l’AG'
  return 'Week-end de l’AG passé'
}
