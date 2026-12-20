import { npcs } from '../activities'
import type { Category, Changes, Choice, Event, Life, RomanceId } from '../../game/types'

export const romanceIds: RomanceId[] = ['hayun','mina']
export const romanceName = (id: RomanceId) => npcs.find(npc=>npc.id===id)!.name
export const romanceWith = (id: RomanceId) => romanceName(id)+(id==='hayun'?'과':'와')
export const allowsSideEvents = (life: Life) => !life.final && !life.career && ['high','college','graduate'].includes(life.stage)

export function canStartRomance(life: Life,id: RomanceId) {
  const {affinity,trust} = life.relationships[id]
  return allowsSideEvents(life) && !life.partner && (id!=='mina' || life.stage!=='high') &&
    !life.seen['romance:'+id] && !(id==='hayun' && life.seen['letter-confession']) && affinity>=36 && trust>=29
}

const back: Choice = {id:'back',label:'돌아가기',result:'',action:'cancel'}
const finish = (id: string, title: string, description: string, category: Category, choices: Choice[]): Event =>
  ({id,title,description,art:'street',category,choices:[...choices,back],importance:category==='관계'?4:2,record:true})

function purchase(id: string, label: string, result: string, price: number, effects: Changes, once = true): Choice {
  const flag = 'purchase:'+id
  return {id,label:label+' · '+price.toLocaleString('ko-KR')+'원',result,action:'spend',
    effects:{ ...effects, vitals:{...effects.vitals,money:-price},flag:once?flag:undefined },
    when:life=>life.vitals.money>=price && (!once || !life.flags.includes(flag))}
}

const purchases = [
  purchase('books','전문 서적 사기','사고 싶었던 책으로 읽고 쓰는 연습을 했습니다.',25000,{skills:{language:10}}),
  purchase('course','실무 강좌 듣기','강좌를 마치고 개발과 경제 기초를 연습했습니다.',95000,{skills:{code:9,business:9}}),
  purchase('training','운동 시설 이용권 사기','운동할 곳을 구하면서 체력과 운동 숙련도를 쌓았습니다.',55000,{stats:{fitness:8},skills:{sports:8}}),
  purchase('rest','하루 쉬어 가기','식사를 하고 조용한 곳에서 쉬니 기운이 돌아왔습니다.',20000,{vitals:{health:12,mood:7,stress:-15}},false),
  purchase('donation','지역 복지관에 기부하기','복지관이 식료품을 필요한 이웃에게 전달했습니다.',40000,{morality:7}),
]

export function canDate(life: Life) {
  return Boolean(life.partner && allowsSideEvents(life) && !life.log.some(log=>log.id==='date' && log.tick===life.total))
}

export function sideEvent(life: Life,id: string): Event | undefined {
  if (!allowsSideEvents(life)) return undefined
  if (id==='spending') return finish(id,'돈 쓰기','소지금 '+life.vitals.money.toLocaleString('ko-KR')+'원. 지금 필요한 곳에 써보세요.','경제',purchases)

  const crush = romanceIds.find(person=>id==='romance:'+person && canStartRomance(life,person))
  if (crush) {
    const name = romanceName(crush)
    return finish(id,'마음을 나누는 날','함께 걷던 길에서 '+name+'에게 더 가까워지고 싶다는 이야기를 듣습니다.','관계',[
      {id:'accept',label:'나도 같은 마음이라고 답한다',result:'서로의 마음을 확인하고 만나기로 했습니다.',action:'partner:'+crush,
        effects:{relationship:{id:crush,affinity:8,trust:7},vitals:{mood:8},flag:'first-love'}},
      {id:'friends',label:'친구로 지내고 싶다고 말한다',result:'서로의 마음을 존중하고 친구로 지내기로 했습니다.',
        effects:{relationship:{id:crush,affinity:2,trust:4}}},
    ])
  }
  const partner = life.partner
  if (!partner) return undefined
  if (id==='date' && canDate(life)) return finish(id,romanceWith(partner)+' 함께 보내는 시간','서로 시간을 냈습니다. 어디에서 만날까요?','관계',[
    {id:'walk',label:'공원을 산책한다',result:'한 바퀴를 걷는 동안 서로의 고민을 들었습니다.',
      effects:{relationship:{id:partner,affinity:5,trust:5},vitals:{stress:-5,mood:5}}},
    {id:'cafe',label:'카페에서 이야기한다 · 18,000원',result:'따뜻한 음료를 두고 한동안 하고 싶었던 말을 꺼냈습니다.',
      when:current=>current.vitals.money>=18000,
      effects:{relationship:{id:partner,affinity:7,trust:6},vitals:{money:-18000,mood:9}}},
  ])
  if (id==='relationship-end') return finish(id,'관계를 돌아보는 날',romanceWith(partner)+' 관계를 어떻게 이어갈지 이야기합니다.','관계',[
    {id:'end',label:'서로를 존중하며 연애를 마무리한다',result:'함께 보낸 시간을 기억하기로 하고 각자의 일상으로 돌아갔습니다.',
      action:'partner:none',effects:{relationship:{id:partner,affinity:-6,trust:2},vitals:{mood:-5}}},
  ])
}
