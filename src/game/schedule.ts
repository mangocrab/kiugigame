import { stages } from './config'
import type { Life, Stage } from './types'

const milestones: Record<Stage, Record<number, string[]>> = {
  early:{24:['earlyGrowth']},
  elementary:{72:['elementaryOut']},
  middle:{12:['lostWallet'],36:['middleOut']},
  high:{2:['explore'],16:['festivalAccounts'],22:['midnight-library'],25:['preparation'],32:['csat'],36:['highOut','collegeGate']},
  college:{48:['collegeReview','collegeOut','gradGate']},
  graduate:{24:['thesis','gradOut']},
}

export function opening(stage: Stage) {
  const ids: Record<Stage,string[]> = {
    early:['birth'], elementary:['elementaryIn'], middle:['middleIn'], high:['highIn'],
    college:['collegeIn'], graduate:['gradIn','researchField','gradWork'],
  }
  return ids[stage]
}

export function monthsToAdvance({stage,tick}: Life) {
  const {step,months} = stages[stage]
  const nextMilestone = Object.keys(milestones[stage]).map(Number).find(month=>month>tick) ?? months
  const nextAcademicYear = (stage==='college' || stage==='graduate') ? (Math.floor(tick/12)+1)*12 : months
  return Math.min(step,months-tick,nextMilestone-tick,nextAcademicYear-tick)
}

export function scheduled(life: Life): string[] {
  const {stage,tick} = life
  const fixed = milestones[stage][tick]
  if (fixed) return fixed.filter(id=>!life.seen[id])
  if (stage==='early' && tick%12===0 && tick<stages.early.months) return ['birthday']
  return []
}
