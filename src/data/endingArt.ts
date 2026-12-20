import type { Gender } from '../game/types'

export type ImagePanel = {
  left: number
  top: number
  width: number
  height: number
  aspectRatio: number
  thumbnailPosition?: number
}

// Each sheet has one career per row, with the female lead on the left.
const sheets = [
  ['gamedev'],
  ['programmer', 'security', 'engineer'],
  ['uxengineer', 'research', 'astronomer'],
  ['physicist', 'chemist', 'elementaryteacher'],
  ['teacher', 'professor', 'librarian'],
  ['educator', 'doctor', 'nurse'],
  ['pharmacist', 'careworker', 'author'],
  ['illustrator', 'musician', 'designer'],
  ['broadcaster', 'accountant', 'founder'],
  ['manager', 'marketer', 'civil'],
  ['diplomat', 'firefighter', 'socialworker'],
  ['chef', 'athlete', 'farmer'],
  ['craftsman', 'worker', 'exploring'],
]

const webpSheets = [
  {file:'new-careers-public.webp',careers:['soldier','paramedic','public-advocate','counselor'],insetX:.024,
    rowEdges:[0,381,757,1093,1448].map(pixel=>pixel/1448)},
  {file:'new-careers-shadow.webp',careers:['thief','master-thief','forger','rumor-broker'],insetX:.024},
  {file:'tech-and-business.webp',careers:['hacker','white-hat','scammer'],insetX:.018},
]
const thumbnailPositions: Partial<Record<string, number>> = {
  soldier:0, paramedic:20, 'public-advocate':20, counselor:75, 'master-thief':0, 'white-hat':20,
}
const panels = new Map<string,{file:string;row:number;rows:number;insetX:number;rowEdges?:number[]}>([
  ...sheets.flatMap((careers,sheet)=>careers.map((career,row)=>
    [career,{file:`${sheet}.png`,row,rows:careers.length,insetX:.012}] as const)),
  ...webpSheets.flatMap(({file,careers,insetX,rowEdges})=>careers.map((career,row)=>
    [career,{file,row,rows:careers.length,insetX,rowEdges}] as const)),
])

export function careerEndingArt(career: string, gender: Gender) {
  const frame = panels.get(career)
  if (!frame) return undefined
  const { file, row, rows, insetX, rowEdges } = frame
  const column = gender === 'female' ? 0 : 1
  const insetY = .012
  const rowStart = rowEdges?.[row] ?? row / rows
  const rowEnd = rowEdges?.[row+1] ?? (row+1) / rows
  const availableHeight = rowEnd - rowStart - 2 * insetY
  // The portrait sheet is 3:4, so a 3:2 crop spans twice as much width as height in normalized coordinates.
  const width = rowEdges ? Math.min(.5 - 2 * insetX, availableHeight * 2) : .5 - 2 * insetX
  const height = rowEdges ? width / 2 : availableHeight
  return {
    path: `endings/careers/${file}`,
    panel: {
      left: column / 2 + (.5 - width) / 2,
      top: (rowStart + rowEnd - height) / 2,
      width,
      height,
      aspectRatio: 1.5,
      thumbnailPosition: thumbnailPositions[career],
    },
  }
}
