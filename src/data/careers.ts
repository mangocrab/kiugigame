import type { Career, Education, Field, Skill, Stat } from '../game/types'
import { balance } from '../game/config'
type CareerRow = [string,string,string,Education,Skill?,number?,Stat?,number?,Field?,string?,number?]
const groups: Record<Field, CareerRow[]> = {
  tech: [
    ['programmer','프로그래머','문제를 한 줄씩 풀어내며, 매일 쓰이는 도구를 만듭니다.','high','code',43,'intelligence',33],
    ['gamedev','게임 개발자','상상 속 규칙을 누구나 만질 수 있는 세계로 옮깁니다.','high','code',55,'creativity',48],
    ['security','정보보안 전문가','서비스를 지키고 이용자가 안전하게 기술을 쓰도록 돕습니다.','college','code',57,'diligence',45,'tech','보안 실무'],
    ['white-hat','화이트해커','서비스 운영자의 허가를 받아 보안을 점검하고, 발견한 문제를 담당자에게 제보해 개선을 돕습니다.','high','code',54,'intelligence',45,undefined,'윤리 보안 실무'],
    ['engineer','소프트웨어 엔지니어','동료와 함께 오래 쓸 수 있는 시스템을 설계합니다.','college','code',63,'intelligence',52,'tech'],
    ['uxengineer','웹 접근성 전문가','더 많은 사람이 기술의 문을 열 수 있도록 검토하고 설계합니다.','high','code',35,'social',42],
  ],
  science: [
    ['research','연구원','작은 질문을 검증하고 새로운 근거를 남깁니다.','graduate','research',60,'diligence',44],
    ['astronomer','천문학자','별빛에서 먼 우주의 과거를 읽습니다.','graduate','science',67,'intelligence',55,'science','천체 관측'],
    ['physicist','물리학 연구자','현상의 규칙을 수식과 관측으로 검증합니다.','graduate','math',66,'intelligence',60,'science'],
    ['chemist','화학 연구원','물질의 변화를 실험하고 기록합니다.','graduate','science',59,'diligence',50,'science'],
  ],
  education: [
    ['elementaryteacher','초등학교 교사','자라는 아이들의 첫 질문을 교실에서 만납니다.','college','people',48,'social',49,'education','초등 교원'],
    ['teacher','중등학교 교사','학생들이 스스로 답을 찾는 수업을 만듭니다.','college','people',44,'diligence',47,'education','중등 교원'],
    ['professor','교수','박사 과정과 면접을 지나 연구와 가르침을 잇습니다.','graduate','research',77,'intelligence',64,undefined,'박사·교원'],
    ['librarian','사서','사람과 자료를 연결하고 도서관의 기억을 정리합니다.','college','language',52,'diligence',40,'education','사서 실무'],
    ['educator','교육 프로그램 기획자','배움이 필요한 장소에 새로운 수업을 설계합니다.','high','people',48,'creativity',40],
  ],
  health: [
    ['doctor','의사','의학 교육과 수련을 거쳐 환자의 진료를 맡습니다.','college','care',68,'intelligence',62,'health','의학 전문'],
    ['nurse','간호사','환자에게 필요한 시간을 살피고 회복의 곁을 지킵니다.','college','care',58,'resilience',42,'health','간호 전문'],
    ['pharmacist','약사','약학 과정을 거쳐 약을 조제하고 안전한 복용을 돕습니다.','college','science',65,'diligence',55,'health','약학 전문'],
    ['careworker','돌봄 코디네이터','일상에 도움이 필요한 사람과 지원을 연결합니다.','high','care',48,'social',39],
  ],
  art: [
    ['author','소설가','보통의 순간에 머물며 당신만의 문장을 씁니다.','high','language',65,'creativity',49],
    ['illustrator','일러스트레이터','이야기를 빛과 색으로 장면에 담습니다.','high','art',55,'creativity',53],
    ['musician','음악가','일상의 소리를 자기만의 연주로 바꿉니다.','high','art',63,'resilience',41,undefined,'공연'],
    ['designer','디자이너','보이는 형태와 사람들이 쓰는 방식을 함께 고민합니다.','high','art',48,'creativity',42],
    ['broadcaster','방송 제작자','다른 사람의 이야기가 들리는 화면을 만듭니다.','high','people',54,'creativity',44],
  ],
  business: [
    ['accountant','회계사','실무 수습을 거쳐 숫자로 조직의 상황을 읽고 검증합니다.','college','business',57,'diligence',55,'business','회계 전문'],
    ['founder','창업가','작은 질문에서 시작해 사람들에게 필요한 일을 꾸립니다.','high','business',53,'creativity',38],
    ['manager','경영 기획자','자원과 일정 사이에서 사업의 방향을 잡습니다.','college','business',53,'social',43,'business'],
    ['marketer','마케터','사람들의 생활을 관찰하고 제품이 닿을 자리를 찾습니다.','high','business',40,'social',41],
  ],
  public: [
    ['civil','행정 공무원','채용 과정을 거쳐 지역의 일상과 행정을 돌봅니다.','high','language',40,'diligence',47,undefined,'행정 채용'],
    ['diplomat','외교관','선발 과정을 거쳐 다른 언어와 관점 사이에서 합의를 찾습니다.','college','language',66,'social',57,'public','외교 채용'],
    ['firefighter','소방관','체력과 현장 교육을 거쳐 시민들의 위급한 순간을 돕습니다.','high','sports',60,'fitness',61,undefined,'소방 채용'],
    ['socialworker','지역사회 활동가','동네의 사람과 자원을 연결해 생활을 바꿉니다.','high','care',46,'social',41],
  ],
  practical: [
    ['chef','요리사','바쁜 주방에서 사람을 떠올리며 한 접시를 완성합니다.','high','craft',53,'diligence',41],
    ['athlete','운동선수','자신에게 맞는 호흡으로 훈련하고 경기에 나섭니다.','high','sports',68,'fitness',59],
    ['farmer','농업인','날씨와 땅의 리듬을 읽으며 다음 계절을 준비합니다.','high','craft',34,'fitness',41],
    ['craftsman','생활 공예가','손으로 만든 물건을 사람들의 생활에 들입니다.','high','craft',46,'creativity',44],
    ['worker','일반 사무·현장 실무','일터를 경험하며 앞으로 더 해보고 싶은 일을 찾아갑니다.','high'],
    ['exploring','진로 탐색 중','다음 기회를 알아보면서 자기 속도로 새 생활을 시작합니다.','high'],
  ],
}
const arts: Record<Field,string> = { tech:'tech',science:'science',education:'science',health:'health',art:'art',business:'business',public:'business',practical:'practical' }
const moralityMinimums: Partial<Record<string, number>> = {
  elementaryteacher:45,teacher:45,professor:45,doctor:50,nurse:50,pharmacist:45,
  accountant:45,civil:50,diplomat:50,firefighter:45,security:45,'white-hat':60,careworker:45,socialworker:45,
  research:40,educator:40,librarian:40,manager:40,broadcaster:40,
}
const publicCareers: Career[] = [
  { id:'soldier',title:'군인',field:'public',art:'business',minimum:'high',
    description:'군 복무를 직업으로 삼아 동료와 생활합니다. 새로 온 동료가 낯선 생활에 적응하도록 돕습니다.',
    skill:'sports',level:32,stat:'fitness',statLevel:45,minMorality:45,track:'군 간부 선발' },
  { id:'paramedic',title:'응급구조사',field:'health',art:'health',minimum:'college',major:'health',
    description:'구급차에서 만난 환자가 치료받을 곳까지 안전하게 도착하도록 돕습니다.',
    skill:'care',level:54,stat:'resilience',statLevel:40,minMorality:50,track:'응급구조 자격' },
  { id:'public-advocate',title:'공익 변호사',field:'public',art:'business',minimum:'graduate',major:'public',
    description:'도움을 구할 곳을 몰랐던 사람들에게 법률 상담을 제공하고 그들의 이야기를 듣습니다.',
    skill:'language',level:62,stat:'intelligence',statLevel:52,minMorality:50,track:'법률 전문' },
  { id:'counselor',title:'청소년 상담사',field:'education',art:'science',minimum:'college',major:'education',
    description:'학교와 집 어디에서도 털어놓지 못했던 이야기를 들을 자리를 마련합니다.',
    skill:'people',level:49,stat:'social',statLevel:40,minMorality:45,track:'상담 자격' },
]
const lowMoralityCareers = [
  { id:'hacker',title:'해커',field:'tech',art:'tech',
    description:'허가 없이 타인의 시스템을 건드리며 살아갑니다. 피해가 드러난 뒤에는 오랫동안 쌓은 평판도 잃었습니다.',
    skill:'code',level:54,stat:'intelligence',statLevel:45 },
  { id:'scammer',title:'사기꾼',field:'business',art:'business',
    description:'거짓말로 신뢰를 얻어 이익을 챙깁니다. 약속을 믿었던 사람들이 손해를 보고, 가까운 사람도 하나둘 떠납니다.',
    skill:'business',level:38,stat:'social',statLevel:42 },
  { id:'thief',title:'도둑',field:'practical',art:'practical',
    description:'남의 것을 빼앗아 살아갑니다. 피해를 본 사람들의 이야기가 들릴수록 예전처럼 잠들기 어려워집니다.' },
  { id:'master-thief',title:'대도',field:'practical',art:'practical',
    description:'머리가 좋다는 평판은 오래가지 않았습니다. 큰 사건이 남긴 피해와 끊어진 인연이 이제 일상을 따라다닙니다.',
    stat:'intelligence',statLevel:65 },
  { id:'forger',title:'문서 위조범',field:'business',art:'business',
    description:'거짓 문서로 돈을 받습니다. 그 문서를 믿었다가 피해를 본 사람들 때문에 일상도 흔들리기 시작합니다.',
    skill:'language',level:40,stat:'intelligence',statLevel:48 },
  { id:'rumor-broker',title:'소문 장사꾼',field:'art',art:'art',
    description:'확인되지 않은 이야기를 팔아 생계를 잇습니다. 동네에서는 당신에게 뭔가를 털어놓기 전에 한 번 더 망설입니다.',
    skill:'people',level:37,stat:'social',statLevel:39 },
  { id:'informant', title:'뒷골목 정보상', field:'practical', art:'practical',
    description:'남의 비밀이 거래되는 골목에서 일합니다. 당신을 찾아오는 사람은 늘었지만 속마음을 털어놓는 친구는 드물어졌습니다.',
    skill:'people', level:35 },
  { id:'blackmarket-broker', title:'암시장 중개인', field:'business', art:'business',
    description:'출처를 묻지 않는 거래를 중개합니다. 장부에 이익이 쌓일수록 당신을 믿고 거래할 사람은 줄어듭니다.',
    skill:'business', level:35 },
  { id:'gossip-columnist', title:'가십 칼럼니스트', field:'art', art:'art',
    description:'남의 사생활을 가십 칼럼에 싣습니다. 글을 찾는 사람은 많지만 글에 실린 사람은 오래 상처를 안고 갑니다.',
    skill:'language', level:35 },
] satisfies Omit<Career,'minimum'>[]

export const careers: Career[] = [
  ...(Object.keys(groups) as Field[]).flatMap(field => groups[field].map(
    ([id,title,description,minimum,skill,level,stat,statLevel,major,track,practice]) =>
    ({ id,title,description,minimum,skill,level,stat,statLevel,major,track,practice,field,art:arts[field],
      minMorality:id==='exploring'?undefined:moralityMinimums[id] ?? balance.lowMorality+1 })
  )),
  ...publicCareers,
  ...lowMoralityCareers.map((career): Career => ({ ...career,minimum:'high',maxMorality:balance.lowMorality })),
]
export const careerById = (id: string) => careers.find(item => item.id === id)
