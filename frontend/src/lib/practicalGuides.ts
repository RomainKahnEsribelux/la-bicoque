export type GuidePhase = 'avant' | 'pendant' | 'depart' | 'autres'

export function guidePhase(slug: string): GuidePhase {
  if (slug === 'avant' || slug.startsWith('avant-')) return 'avant'
  if (slug === 'pendant' || slug.startsWith('pendant-')) return 'pendant'
  if (slug === 'depart' || slug.startsWith('depart-')) return 'depart'
  return 'autres'
}
