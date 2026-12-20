import assert from 'node:assert/strict'
import { test } from 'node:test'
import { achievements } from '../src/data/achievements'
import { careers } from '../src/data/careers'
import { careerEndingArt } from '../src/data/endingArt'
import { eventCatalog, randomEvents } from '../src/data/events'
import { acquiredTraits, moralityTraits, startingMorality, traits } from '../src/data/traits'
import { calendar, statNames } from '../src/game/config'
import { acknowledge, advance, careerOptions, choose, currentEvent, drawTraits, eligibleEvent, openSideEvent, startLife } from '../src/game/engine'
import { chooseCareer, trackProgress } from '../src/game/journal'
import type { Life, Rarity, Stage } from '../src/game/types'
import { blankSave, localGameStorage } from '../src/services/storage'

const dates = '2026-11-23T00:00:00.000Z'
const common = ['curious','orderly','keen']
const newLife = (seed=42) => startLife('female',common,1,seed,dates)

test('content catalog has distinct stories, branches, and all requested minimums', () => {
  assert.equal(randomEvents.length,108)
  assert.equal(new Set(randomEvents.map(event=>event.id)).size,108)
  assert.equal(new Set(randomEvents.map(event=>event.title)).size,108)
  assert.equal(new Set(randomEvents.map(event=>event.description)).size,108)
  assert.deepEqual(['early','elementary','middle','high','college','graduate'].map(stage=>
    randomEvents.filter(event=>event.stages?.length===1 && event.stages[0]===stage).length),[10,16,16,28,16,11])
  for (const event of randomEvents) {
    assert.ok(event.choices.length>=2)
    assert.equal(new Set(event.choices.map(choice=>choice.result)).size,event.choices.length)
    assert.ok(event.choices.every(choice=>choice.effects && Object.keys(choice.effects).length>0))
  }
  assert.equal(traits.length,36)
  assert.ok(acquiredTraits.length>=20)
  assert.equal(careers.length,51)
  assert.equal(achievements.length,49)
})

test('morality traits are offered at the start and only affect starting morality once', () => {
  assert.ok(drawTraits([],()=>0).some(trait=>trait.initialMorality!==undefined))
  assert.ok(drawTraits([],()=>.999).some(trait=>trait.initialMorality!==undefined))
  assert.deepEqual(moralityTraits.map(trait=>[trait.rarity,trait.initialMorality]),[
    ['common',4],['common',-4],['rare',8],['rare',-8],['legendary',12],['legendary',-12],
  ])
  for (const [direction,expected] of [[1,74],[-1,26]]) {
    const selected=moralityTraits.filter(trait=>Math.sign(trait.initialMorality ?? 0)===direction)
    const life=startLife('female',selected.map(trait=>trait.id),1,42,dates)
    assert.equal(life.morality,expected)
    assert.equal(life.morality,startingMorality(selected))
    assert.equal(choose(life,'birth','hold').morality,expected)
    assert.ok(trackProgress(blankSave(),life,dates).profile.achievements['morality-trait'])
  }

  const low=startLife('female',['looks-away','orderly','keen'],1,42,dates)
  const high=startLife('female',['keeps-promises','orderly','keen'],1,42,dates)
  for (const life of [low,high]) {
    const returned=choose({...life,stage:'middle',morality:60,queue:[{id:'lostWallet'}]},'lostWallet','return')
    const save=trackProgress(blankSave(),returned,dates)
    assert.equal(Boolean(save.profile.achievements['changed-direction']),life===low)
    const raw=JSON.stringify(save)
    const restored=localGameStorage('morality-trait',()=>({getItem:()=>raw,setItem:()=>{}})).load()
    assert.equal(restored.notice,undefined)
    assert.equal(restored.save.life?.morality,70)
  }
})

test('all 27 rarity combinations can be drafted without duplicates and initial stats apply once', () => {
  const rarities: Rarity[] = ['common','rare','legendary']
  for (const choices of rarities.flatMap(a=>rarities.flatMap(b=>rarities.map(c=>[a,b,c])))) {
    const selected: string[] = []
    for (const rarity of choices) {
      const cards=drawTraits(selected,()=>.11)
      assert.deepEqual(cards.map(card=>card.rarity),rarities)
      assert.ok(cards.every(card=>!selected.includes(card.id)))
      selected.push(cards.find(card=>card.rarity===rarity)!.id)
    }
    assert.equal(new Set(selected).size,3)
    const female=startLife('female',selected,1,22,dates)
    const male=startLife('male',selected,1,22,dates)
    assert.deepEqual(female.stats,male.stats)
    for (const stat of Object.keys(statNames) as (keyof Life['stats'])[]) {
      assert.equal(female.stats[stat],16+traits.filter(trait=>selected.includes(trait.id)).reduce((sum,trait)=>sum+(trait.initial[stat]??0),0))
    }
  }
})

test('birth applies once and relationships retain their interaction history', () => {
  const original=newLife()
  const next=choose(original,'birth','hold')
  assert.equal(original.stats.resilience,16)
  assert.equal(next.stats.resilience,18)
  assert.equal(choose(next,'birth','hold'),next)
  assert.equal(next.relationships.family.trust,62)
  assert.equal(next.relationships.family.interactions.length,1)
  const ready=acknowledge(next)
  assert.equal(advance(ready,['read','read']),ready)
  assert.equal(advance(ready,['study']),ready)
  assert.equal(advance(ready,['read','rest','exercise']),ready)
  const period=advance(ready,['read','family'])
  assert.equal(period.tick,6)
  assert.ok(period.skills.language>0 && period.relationships.family.trust>62)
})

test('rare activity traits apply to earlier activities and retain their specializations', () => {
  const ready = acknowledge(choose(newLife(), 'birth', 'hold'))
  const plan = [
    { trait:'precise', stage:'early', activity:'read', skill:'language' },
    { trait:'precise', stage:'college', activity:'major', skill:'research' },
    { trait:'focus', stage:'elementary', activity:'study', skill:'math' },
    { trait:'focus', stage:'college', activity:'research', skill:'research' },
    { trait:'planner', stage:'middle', activity:'project', skill:'code' },
    { trait:'planner', stage:'high', activity:'work', skill:'business' },
    { trait:'mediator', stage:'elementary', activity:'friends', skill:'people' },
    { trait:'mediator', stage:'middle', activity:'club', skill:'people' },
  ] as const
  for (const {trait,stage,activity,skill} of plan) {
    const life: Life = {...ready,stage,innate:['sunny','nimble','dreamer']}
    const boosted = advance({...life,innate:[trait,'nimble','dreamer']},[activity])
    const baseline = advance(life,[activity])
    assert.ok(boosted.skills[skill]>baseline.skills[skill],trait+' / '+activity)
    assert.deepEqual(boosted.vitals,baseline.vitals)
  }
})

test('conditional and follow-up events require their stage, time, flags and choices', () => {
  const life=newLife()
  const demo=eventCatalog.get('game-demo')!
  assert.equal(eligibleEvent(life,demo),false)
  const high: Life={...life,stage:'high',tick:6,queue:[],counts:{project:2}}
  assert.equal(eligibleEvent(high,demo),false)
  high.counts.project=3
  assert.equal(eligibleEvent(high,demo),true)
  const after=eventCatalog.get('after-demo')!
  assert.equal(eligibleEvent(high,after),false)
  high.queue=[{id:'game-demo'}]
  let next=choose(high,'game-demo','0')
  assert.ok(next.acquired.includes('developer'))
  assert.equal(eligibleEvent(next,after),true)
  next={...acknowledge(next),queue:[{id:'future-letter'}]}
  assert.equal(choose(next,'future-letter','2'),next)
  next=choose(next,'future-letter','0')
  assert.equal(currentEvent(next)?.id,'missing-room')
  next=choose(acknowledge(next),'missing-room','0')
  assert.ok(next.flags.includes('fate-rebel'))
  assert.equal(eligibleEvent(next,demo),false)
})

type Plan = 'high'|'college'|'graduate'
function simulate(plan:Plan,seed:number,join: string[] = ['study','project','rest'],careerPreference?:string, examOverride?:'sit'|'skip', eventChoices:Record<string,string> = {}) {
  let save=trackProgress(blankSave(),newLife(seed),dates)
  let loops=0
  while (save.life && !save.life.career && loops++<650) {
    const life=save.life
    let next=life
    const event=currentEvent(life)
    if (life.summary || life.outcome) next=acknowledge(life)
    else if (event) {
      if (eventCatalog.has(event.id)) assert.ok(eligibleEvent({...life,queue:life.queue.slice(1)},event),event.id+' '+calendar(life).label)
      const defaults: Record<string,string> = {
        csat:examOverride ?? (plan==='high'?'skip':'sit'),preparation:plan==='high'?'work':examOverride==='skip'?'school':'csat',
        explore:'tech',collegeGate:plan==='high'?'direct':'tech',
        gradGate:plan==='graduate'?'grad':'direct',researchField:'tech',professional:'skip',
      }
      const options=event.choices.filter(choice=>!choice.when||choice.when(life))
      const choice=options.find(item=>item.id===(eventChoices[event.id] ?? defaults[event.id])) ?? options[0]
      assert.ok(choice)
      next=choose(life,event.id,choice.id)
    } else if (life.final) {
      const options=careerOptions(life)
      assert.ok(options.some(career=>career.id==='exploring'))
      save=chooseCareer(save,options.find(item=>item.id===careerPreference)?.id ?? options[0].id,dates)
      break
    } else {
      const activity: Record<Stage,string[]> = {
        early:['read','hobby'],elementary:['study','exercise','hobby'],middle:['study','project','exercise'],
        high:join,college:['major','research','rest'],graduate:['research','major','rest'],
      }
      next=advance(life,activity[life.stage])
    }
    assert.notEqual(next,life,'blocked at '+life.stage+' '+life.tick)
    save=trackProgress(save,next,dates)
  }
  assert.ok(loops<650)
  assert.ok(save.life?.career)
  return save
}

test('36 complete deterministic runs cover all education routes, mandatory milestones, and sane values', () => {
  const paths: Plan[] = ['high','college','graduate']
  const commonMilestones=['birth','earlyGrowth','elementaryIn','elementaryOut','middleIn','lostWallet','middleOut','highIn','explore','festivalAccounts','preparation','csat','highOut','collegeGate']
  const university=['collegeIn','collegeReview','collegeOut','gradGate']
  const graduate=['gradIn','researchField','gradWork','thesis','gradOut']
  for (const plan of paths) for (let seed=1;seed<=12;seed++) {
    const save=simulate(plan,seed)
    const {life,profile}=save
    assert.ok(life)
    assert.equal(life.education,plan)
    assert.equal(life.log.find(log=>log.id==='csat')?.period,'고등학교 3학년 · 11월')
    assert.equal(life.exam===undefined,plan==='high')
    assert.equal(life.terms,plan==='high'?0:8)
    assert.ok((life.counts.study ?? 0)<=24)
    assert.ok(['term','middleExam','finalExam','grades','vacation','course'].every(id=>!life.seen[id]))
    commonMilestones.forEach(id=>assert.ok(life.seen[id],id))
    assert.ok(life.seen['math-invitation'] && life.seen['sports-invitation'] && life.seen['art-invitation'])
    university.forEach(id=>assert.equal(Boolean(life.seen[id]),plan!=='high',id))
    graduate.forEach(id=>assert.equal(Boolean(life.seen[id]),plan==='graduate',id))
    assert.ok(life.log.filter(log=>eventCatalog.has(log.id)).length>0)
    assert.ok(Object.values(life.stats).every(value=>value>=0 && value<=100))
    assert.ok(life.acquired.includes('bookworm') && life.acquired.includes('developer'))
    assert.ok(profile.achievements.first && profile.achievements.common && profile.achievements.high)
    assert.equal(profile.runs.length,1)
    assert.equal(profile.runs[0].education,plan)
    assert.ok(profile.runs[0].story[0].includes('호기심'))
    assert.ok(profile.runs[0].story.at(-1)?.includes(careers.find(career=>career.id===life.career)!.title))
    for (const paragraph of profile.runs[0].story.slice(1,-1)) {
      if (paragraph.includes('「')) assert.ok(life.log.some(log=>paragraph.includes('「'+log.title+'」') && paragraph.includes(log.result)))
    }
    assert.equal(chooseCareer(save,life.career!,dates),save)
  }
})

test('middle school invitations use completed childhood activities and abilities', () => {
  const life: Life={...newLife(),stage:'middle',queue:[{id:'middleIn'}]}
  const ability={...life,stats:{...life.stats,intelligence:24,fitness:25,social:24,creativity:29},
    skills:{...life.skills,math:10,sports:14,people:8,art:18}}
  assert.deepEqual(choose(ability,'middleIn','schedule').queue,[])

  const eligible={...ability,counts:{study:3,exercise:3,friends:2,volunteer:1,hobby:4}}
  const expected=['math-invitation','sports-invitation','peer-invitation','art-invitation']
  const entered=choose(eligible,'middleIn','schedule')
  assert.deepEqual(entered.queue.map(item=>item.id),expected)

  const belowSocial={...eligible,stats:{...eligible.stats,social:23}}
  const afterGreeting=choose(belowSocial,'middleIn','peer')
  assert.equal(afterGreeting.stats.social,25)
  assert.deepEqual(afterGreeting.queue.map(item=>item.id),expected.filter(id=>id!=='peer-invitation'))

  const raw=JSON.stringify({...blankSave(),life:entered})
  const restored=localGameStorage('invitations',()=>({getItem:()=>raw,setItem:()=>{}})).load()
  assert.equal(restored.notice,undefined)
  let next=acknowledge(restored.save.life!)
  for (const id of expected) {
    assert.equal(currentEvent(next)?.id,id)
    next=acknowledge(choose(next,id,'0'))
    assert.equal(next.seen[id],1)
  }
  assert.equal(next.queue.length,0)
  assert.ok(next.skills.math>eligible.skills.math && next.skills.people>eligible.skills.people)
  assert.ok(trackProgress(blankSave(),next,dates).profile.achievements['school-invitation'])
  assert.equal(choose(next,'middleIn','schedule'),next)
})

test('profile retains independent run archives and storage recovers a pending choice from a previous snapshot', () => {
  const state=simulate('high',17)
  assert.ok(state.profile.runs[0].career)
  const storage=new Map<string,string>()
  const userStore=localGameStorage('test',()=>({
    getItem:key=>storage.get(key)??null,
    setItem:(key,value)=>{storage.set(key,value)},
  }))
  userStore.save(state)
  assert.deepEqual(userStore.load().save,JSON.parse(JSON.stringify(state)))
  const second=trackProgress(state,startLife('male',['fate','genius','versatile'],state.profile.next,17,dates),dates)
  userStore.save(second)
  const outcome=trackProgress(second,choose(second.life!,'birth','light'),dates)
  userStore.save(outcome)
  assert.equal(userStore.load().save.life?.outcome?.title,'세상에 온 날')
  assert.ok(userStore.load().save.profile.achievements.first)
  assert.equal(userStore.load().save.profile.runs.length,1)
  storage.set('life-undecided:test:v1','{broken')
  const recovered=userStore.load()
  assert.ok(recovered.notice?.includes('복구'))
  assert.equal(recovered.save.life?.queue[0].id,'birth')
  assert.equal(recovered.save.profile.runs.length,1)
  storage.set('life-undecided:test:v1:backup','null')
  assert.deepEqual(userStore.load().save,blankSave())
})

test('student-record admission works without a CSAT score and credentials gate specialist careers', () => {
  const university=simulate('college',95,['study','project','rest'],undefined,'skip')
  const life=university.life!
  assert.equal(life.education,'college')
  assert.equal(life.exam,undefined)
  assert.ok(life.seen.collegeIn)
  const professional: Life={...life,career:undefined,queue:[{id:'professional'}],major:'health',
    skills:{...life.skills,care:85},stats:{...life.stats,intelligence:85,resilience:80},morality:50}
  assert.ok(!careerOptions(professional).some(career=>career.id==='doctor'))
  const belowMinimum={...professional,morality:49}
  assert.ok(!currentEvent(belowMinimum)?.choices.some(choice=>choice.id==='doctor'))
  assert.equal(choose(belowMinimum,'professional','doctor'),belowMinimum)
  const qualified=choose(professional,'professional','doctor')
  assert.ok(qualified.flags.includes('qualified:doctor'))
  assert.ok(careerOptions(qualified).some(career=>career.id==='doctor'))
  assert.ok(!careerOptions({...qualified,morality:49}).some(career=>career.id==='doctor'))
  assert.ok(!careerOptions({...qualified,education:'high'}).some(career=>career.id==='doctor'))
  const done=chooseCareer({...university,life:{...acknowledge(qualified),id:life.id+'-qualified'}},'doctor',dates)
  assert.equal(done.profile.runs[0].age,28)
})

test('morality decisions can unlock an ending through a full high school route', () => {
  const save=simulate('high',42,['work','friends','rest'],'blackmarket-broker','skip',{
    lostWallet:'keep',festivalAccounts:'hide','group-chat':'2','team-credit':'2','midnight-library':'1',
  })
  const life=save.life!
  assert.ok(life.seen.lostWallet && life.seen.festivalAccounts)
  assert.ok(life.morality<=30)
  assert.equal(life.career,'blackmarket-broker')
  assert.equal(save.profile.runs[0].morality,life.morality)
})

test('soldier and master thief can be reached with normal activities', () => {
  const soldier=simulate('high',42,['exercise','study','rest'],'soldier','skip',{professional:'soldier'})
  assert.equal(soldier.life?.career,'soldier')
  assert.ok(soldier.profile.achievements['public-service'])
  const thief=simulate('high',42,['study','read','rest'],'master-thief','skip',{
    lostWallet:'keep',festivalAccounts:'hide','group-chat':'2','team-credit':'2','midnight-library':'1',
  })
  assert.equal(thief.life?.career,'master-thief')
  assert.ok(thief.profile.achievements['master-thief-ending'])
})

test('part-time shifts differ in pay and morality and cannot share a turn', () => {
  const life: Life={...newLife(),stage:'high',queue:[]}
  const regular=advance(life,['work'])
  const dark=advance(life,['dark-work'])
  assert.equal(regular.vitals.money,38000)
  assert.equal(regular.morality,50)
  assert.equal(dark.vitals.money,80000)
  assert.equal(dark.morality,42)
  assert.equal(dark.counts['dark-work'],1)
  assert.equal(dark.counts.work,undefined)
  assert.ok(dark.summary?.changes.includes('도덕성 -8'))
  assert.ok(trackProgress(blankSave(),dark,dates).profile.achievements['dark-pay'])
  assert.equal(advance(life,['work','dark-work']),life)
  const middle={...life,stage:'middle' as const}
  assert.equal(advance(middle,['dark-work']),middle)
})

test('new careers can be reached through regular play and respect morality and qualifications', () => {
  const saves=[
    simulate('high',42,undefined,'white-hat','skip',{professional:'white-hat'}),
    simulate('high',42,['project','dark-work','rest'],'hacker','skip'),
    simulate('high',42,['dark-work','friends','rest'],'scammer','skip'),
  ]
  const [whiteHat,hacker,scammer]=saves.map(save=>save.life!)
  assert.equal(whiteHat.career,'white-hat')
  assert.equal(hacker.career,'hacker')
  assert.equal(scammer.career,'scammer')
  assert.ok(whiteHat.flags.includes('qualified:white-hat'))
  assert.ok(!careerOptions({...whiteHat,morality:59}).some(career=>career.id==='white-hat'))
  assert.ok(!careerOptions({...whiteHat,flags:[]}).some(career=>career.id==='white-hat'))
  assert.ok(!careerOptions({...hacker,morality:31}).some(career=>career.id==='hacker'))
  assert.ok(!careerOptions({...scammer,morality:31}).some(career=>career.id==='scammer'))
  for (const save of saves) {
    const id=save.life!.career+'-ending'
    const run=save.profile.runs[0]
    assert.ok(save.profile.achievements[id])
    assert.ok(run.achievements.includes(id))
    const archived=structuredClone(save)
    delete archived.profile.achievements[id]
    archived.profile.runs[0].achievements=run.achievements.filter(achievement=>achievement!==id)
    const raw=JSON.stringify(archived)
    const restored=localGameStorage('old-career',()=>({getItem:()=>raw,setItem:()=>{}})).load()
    assert.equal(restored.notice,undefined)
    assert.equal(restored.save.profile.achievements[id],run.date)
    assert.ok(restored.save.profile.runs[0].achievements.includes(id))
  }
})

test('the scheduled special event follows its chosen branch exactly once', () => {
  const high: Life={...newLife(),stage:'high',tick:21,total:213,queue:[]}
  const advanced=acknowledge(advance(high,['read']))
  assert.equal(advanced.tick,22)
  assert.equal(currentEvent(advanced)?.id,'midnight-library')
  const opened=acknowledge(choose(advanced,'midnight-library','0'))
  assert.equal(currentEvent(opened)?.id,'borrowed-tomorrow')
  const read=acknowledge(choose(opened,'borrowed-tomorrow','0'))
  assert.ok(trackProgress(blankSave(),read,dates).profile.achievements['midnight-memory'])
  assert.ok(!eligibleEvent(read,eventCatalog.get('midnight-library')!))
  assert.equal(currentEvent(acknowledge(choose(advanced,'midnight-library','1'))),undefined)
})

test('thief and master thief require low morality while established careers close', () => {
  const base: Life={...newLife(),stage:'high',tick:36,education:'high',final:true,queue:[],morality:30}
  const capable={...base,stats:{...base.stats,intelligence:65,diligence:70,fitness:70},
    skills:{...base.skills,code:80,language:80,sports:70},flags:['qualified:civil','qualified:soldier']}
  const ids=(life:Life)=>careerOptions(life).map(career=>career.id)
  assert.ok(ids(capable).includes('master-thief'))
  assert.ok(ids(capable).includes('thief'))
  assert.ok(!ids(capable).includes('programmer'))
  assert.ok(!ids({...capable,stats:{...capable.stats,intelligence:64}}).includes('master-thief'))
  const eligible=ids({...capable,morality:50})
  for (const id of ['civil','soldier','programmer']) assert.ok(eligible.includes(id),id)
  for (const id of ['thief','master-thief']) assert.ok(!eligible.includes(id),id)
  for (const id of ['soldier','paramedic','public-advocate','counselor','thief','master-thief','forger','rumor-broker']) {
    assert.ok(careerEndingArt(id,'female')?.path.endsWith('.webp'),id)
    assert.ok(careerEndingArt(id,'male')!.panel.left>careerEndingArt(id,'female')!.panel.left,id)
  }
})

test('spending, romance and paid dates apply through regular event choices and save', () => {
  const life: Life={...newLife(),stage:'high',tick:6,total:168,queue:[]}
  assert.equal(openSideEvent(life,'romance:hayun'),life)
  const ready={...life,vitals:{...life.vitals,money:60000},relationships:{...life.relationships,
    hayun:{...life.relationships.hayun,affinity:38,trust:30}}}
  const shop=openSideEvent(ready,'spending')
  assert.equal(choose(shop,'spending','course'),shop)
  assert.equal(choose(shop,'spending','back').queue.length,0)
  const purchased=acknowledge(choose(shop,'spending','books'))
  assert.equal(purchased.vitals.money,35000)
  assert.equal(purchased.skills.language,life.skills.language+10)
  const reopened=openSideEvent(purchased,'spending')
  assert.equal(choose(reopened,'spending','books'),reopened)

  const dating=acknowledge(choose(openSideEvent(purchased,'romance:hayun'),'romance:hayun','accept'))
  assert.equal(dating.partner,'hayun')
  const date=acknowledge(choose(openSideEvent(dating,'date'),'date','cafe'))
  assert.equal(date.vitals.money,17000)
  assert.equal(openSideEvent(date,'date'),date)
  assert.ok(date.relationships.hayun.affinity>dating.relationships.hayun.affinity)
  const done=trackProgress(blankSave(),date,dates)
  const raw=JSON.stringify(done)
  const restored=localGameStorage('romance',()=>({getItem:()=>raw,setItem:()=>{}})).load().save
  assert.equal(restored.life?.partner,'hayun')
  assert.ok(restored.profile.achievements['first-purchase'] && restored.profile.achievements['first-relationship'] && restored.profile.achievements['date-memory'])
  const separated=choose(openSideEvent(date,'relationship-end'),'relationship-end','end')
  assert.equal(separated.partner,undefined)
  const separatedRaw=JSON.stringify({...done,life:separated})
  assert.equal(localGameStorage('romance',()=>({getItem:()=>separatedRaw,setItem:()=>{}})).load().save.life?.partner,undefined)
})

test('low morality endings honor skill and morality thresholds at final selection', () => {
  const life: Life={...newLife(),stage:'high',tick:36,education:'high',final:true,queue:[],morality:30}
  for (const [id,skill] of [['informant','people'],['blackmarket-broker','business'],['gossip-columnist','language']] as const) {
    const eligible={...life,skills:{...life.skills,[skill]:35}}
    const save={...blankSave(),life:eligible}
    assert.equal(chooseCareer(save,id,dates).life?.career,id)
    const lowSkill={...save,life:{...eligible,skills:{...eligible.skills,[skill]:34}}}
    const highMorality={...save,life:{...eligible,morality:31}}
    assert.equal(chooseCareer(lowSkill,id,dates),lowSkill)
    assert.equal(chooseCareer(highMorality,id,dates),highMorality)
  }
})

test('morality stays within bounds and older saves retain finished records', () => {
  const life={...newLife(),stage:'middle' as const,queue:[{id:'lostWallet'}]}
  const honest=choose({...life,morality:98},'lostWallet','return')
  assert.equal(honest.morality,100)
  assert.ok(honest.outcome?.changes.includes('도덕성 +2'))
  const dishonest=choose({...life,morality:3},'lostWallet','keep')
  assert.equal(dishonest.morality,0)
  assert.ok(dishonest.outcome?.changes.includes('도덕성 -3'))

  const save=simulate('high',17)
  const raw=JSON.stringify(save,(key,value)=>key==='morality'?undefined:value)
  const recovered=localGameStorage('legacy',()=>({getItem:()=>raw,setItem:()=>{}})).load()
  assert.equal(recovered.notice,undefined)
  assert.equal(recovered.save.life?.morality,50)
  assert.equal(recovered.save.life?.career,save.life?.career)
  assert.equal(recovered.save.profile.runs[0].career,save.profile.runs[0].career)
  assert.equal(recovered.save.profile.runs[0].morality,undefined)
})

test('an older save skips pending routine choices and retains its main story event', () => {
  const life={...newLife(),stage:'high',tick:32,queue:[{id:'term'},{id:'finalExam'},{id:'csat'}]}
  const raw=JSON.stringify({...blankSave(),life})
  const loaded=localGameStorage('old-queue',()=>({getItem:()=>raw,setItem:()=>{}})).load()
  assert.equal(loaded.notice,undefined)
  assert.deepEqual(loaded.save.life?.queue,[{id:'csat'}])
})
