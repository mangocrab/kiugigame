import { toEvent } from './catalog'
import type { Condition } from '../../game/types'

const atMiddleEntry = (condition: Condition): Condition => life => life.tick===0 && condition(life)

export const schoolInvitations = [
  toEvent(['math-invitation','교내 수학 경시대회','학교','classroom',
    '초등학교 때부터 꾸준히 수학을 공부한 기록을 보고 선생님이 경시대회 참가를 제안합니다.',
    ['경시대회에 참가한다','마지막 문제의 풀이를 발표하고 심사위원에게 다른 접근법을 배웠습니다.','math:9 i:3 g:4'],
    ['친구들과 연습 문제를 푼다','서로 다른 풀이를 비교하면서 막혔던 부분을 설명할 수 있게 됐습니다.','math:5 team:4']], 'middle', {
    importance:4, when:atMiddleEntry(life=>(life.counts.study ?? 0)>=3 && life.stats.intelligence>=24 && life.skills.math>=10),
  }),
  toEvent(['sports-invitation','학교 간 운동대회','성장','field',
    '오래 운동해 온 기록을 본 체육 선생님이 학교 간 운동대회의 이어달리기 팀에 빈자리가 있다고 알려줍니다.',
    ['이어달리기 팀에 합류한다','마지막 주자에게 무사히 바통을 넘기고 팀원들과 함께 완주를 축하했습니다.','run:9 f:3 @jun:5:4'],
    ['연습에 함께하고 대회 날 응원한다','팀원들이 호흡을 맞추는 동안 곁에서 응원했습니다.','run:4 team:4 m:3']], 'middle', {
    importance:4, when:atMiddleEntry(life=>(life.counts.exercise ?? 0)>=3 && life.stats.fitness>=25 && life.skills.sports>=14),
  }),
  toEvent(['peer-invitation','새 친구를 맞는 날','관계','classroom',
    '친구들과 어울리거나 봉사하던 경험을 아는 담임이 신입생 교류 모임을 함께 맡아 달라고 합니다.',
    ['모임을 진행한다','혼자 앉아 있던 친구도 자기 관심사를 이야기했고, 모임이 끝난 뒤 몇 사람이 다시 만나기로 했습니다.','team:9 s:3 @jun:5:6'],
    ['안내를 맡아 한 명씩 맞이한다','같은 취미가 있는 두 친구를 소개해 주면서 말을 건네는 일이 한결 편해졌습니다.','team:5 care:4 @jun:3:4']], 'middle', {
    importance:4, when:atMiddleEntry(life=>(life.counts.friends ?? 0)+(life.counts.volunteer ?? 0)>=3 && life.stats.social>=24 && life.skills.people>=8),
  }),
  toEvent(['art-invitation','우리 동네 학생 전시회','성장','library',
    '어릴 때부터 만든 작품을 모아 둔 파일을 보고 도서관에서 학생 전시회에 출품해 달라는 연락이 왔습니다.',
    ['아끼던 작품을 출품한다','작품 옆에 처음 받아 보는 감상 쪽지가 붙었습니다.','art:9 c:3 m:4'],
    ['친구와 전시를 꾸민다','어떤 순서로 놓아야 각자의 이야기가 잘 전해지는지 함께 고민했습니다.','art:5 craft:4 team:3']], 'middle', {
    importance:4, when:atMiddleEntry(life=>(life.counts.hobby ?? 0)>=4 && life.stats.creativity>=29 && life.skills.art>=18),
  }),
]
